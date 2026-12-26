/* =========================================================================
   DARESHYA — Vercel Serverless AI Proxy (/api/analyze)
   Reads META_API_KEY, GEMINI_API_KEY, OPENAI_API_KEY from Vercel Env Vars.
   Zero keys exposed in GitHub or client-side bundles.
   ========================================================================= */

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const { provider, systemInstruction, userText, imageDataUrl } = body;

    if (!provider || !userText) {
      return res.status(400).json({ error: 'Missing provider or userText' });
    }

    let rawText = '';

    if (provider === 'gemini') {
      const key = process.env.GEMINI_API_KEY;
      if (!key) return res.status(400).json({ error: 'MISSING_SERVER_KEY:gemini' });

      const parts = [{ text: (systemInstruction ? systemInstruction + '\n\nTarget:\n' : '') + userText }];
      if (imageDataUrl) {
        const m = String(imageDataUrl).match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/);
        if (m) {
          parts.push({ inline_data: { mime_type: m[1], data: m[2] } });
        }
      }

      const apiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(key)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts }],
            generationConfig: { temperature: 0.4, responseMimeType: 'application/json' }
          })
        }
      );

      if (!apiRes.ok) {
        const errTxt = await apiRes.text().catch(() => '');
        return res.status(apiRes.status).json({ error: `Gemini API ${apiRes.status}: ${errTxt.slice(0, 180) || apiRes.statusText}` });
      }
      const data = await apiRes.json();
      rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    } else if (provider === 'openai') {
      const key = process.env.OPENAI_API_KEY;
      if (!key) return res.status(400).json({ error: 'MISSING_SERVER_KEY:openai' });

      const userContent = [{ type: 'text', text: userText }];
      if (imageDataUrl) {
        userContent.push({ type: 'image_url', image_url: { url: imageDataUrl } });
      }

      const apiRes = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${key}`
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          temperature: 0.4,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: systemInstruction || '' },
            { role: 'user', content: userContent }
          ]
        })
      });

      if (!apiRes.ok) {
        const errTxt = await apiRes.text().catch(() => '');
        return res.status(apiRes.status).json({ error: `OpenAI API ${apiRes.status}: ${errTxt.slice(0, 180) || apiRes.statusText}` });
      }
      const data = await apiRes.json();
      rawText = data?.choices?.[0]?.message?.content || '';
    } else if (provider === 'meta') {
      const key = process.env.META_API_KEY;
      if (!key) return res.status(400).json({ error: 'MISSING_SERVER_KEY:meta' });

      const apiRes = await fetch('https://api.llama.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${key}`
        },
        body: JSON.stringify({
          model: 'Llama-4-Maverick-17B-128E-Instruct-FP8',
          temperature: 0.4,
          messages: [
            { role: 'system', content: systemInstruction || '' },
            { role: 'user', content: userText }
          ]
        })
      });

      if (!apiRes.ok) {
        const errTxt = await apiRes.text().catch(() => '');
        return res.status(apiRes.status).json({ error: `Meta AI API ${apiRes.status}: ${errTxt.slice(0, 180) || apiRes.statusText}` });
      }
      const data = await apiRes.json();
      rawText = data?.choices?.[0]?.message?.content || '';
    } else {
      return res.status(400).json({ error: `Unknown provider: ${provider}` });
    }

    return res.status(200).json({ raw: rawText });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Serverless proxy error' });
  }
};
