/* =========================================================================
   DARESHYA — Vercel Serverless AI Proxy (/api/analyze)
   Strict single-API routing backed by centralized cloud DB (api_keys).
   Never silently falls back to a different AI provider.
   Never logs raw API keys.
   ========================================================================= */

const { resolveProviderKey } = require('./_store');

const PROVIDER_DISPLAY = {
  openai: 'ChatGPT',
  meta: 'Meta',
  gemini: 'Gemini'
};

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const { provider, systemInstruction, userText, imageDataUrl } = body;

    if (!provider || !PROVIDER_DISPLAY[provider] || !userText) {
      return res.status(400).json({ error: 'Missing or invalid provider/userText' });
    }

    const displayName = PROVIDER_DISPLAY[provider];
    const key = await resolveProviderKey(provider);
    if (!key) {
      return res.status(400).json({
        error: `MISSING_SERVER_KEY:${provider}`,
        message: `Please save your ${displayName} API key first`
      });
    }

    let rawText = '';

    if (provider === 'gemini') {
      const parts = [{ text: (systemInstruction ? systemInstruction + '\n\nTarget:\n' : '') + userText }];
      if (imageDataUrl) {
        const m = String(imageDataUrl).match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/);
        if (m) {
          parts.push({ inline_data: { mime_type: m[1], data: m[2] } });
        }
      }

      const apiRes = await fetch(
        'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': key
          },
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
    }

    return res.status(200).json({ raw: rawText, provider, providerLabel: displayName });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Serverless proxy error' });
  }
};
