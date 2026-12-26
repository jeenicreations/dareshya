/* =========================================================================
   DARESHYA — Cross-Device API Keys Sync Endpoint (/api/keys)
   GET  -> Fetches saved api_keys (openai_key, meta_key, gemini_key, updated_at)
   POST -> Upserts saved api_keys into centralized cloud DB (Supabase/Firestore)
   Never logs raw API keys.
   ========================================================================= */

const { readCloudKeys, writeCloudKeys } = require('./_store');

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');

  try {
    if (req.method === 'GET') {
      const result = await readCloudKeys();
      // Do not leak raw server env vars to client; only report whether env fallback exists
      return res.status(200).json({
        configured: result.configured,
        backend: result.backend,
        openai_key: result.keys.openai_key,
        meta_key: result.keys.meta_key,
        gemini_key: result.keys.gemini_key,
        updated_at: result.keys.updated_at,
        env_present: {
          openai: Boolean(process.env.OPENAI_API_KEY),
          meta: Boolean(process.env.META_API_KEY),
          gemini: Boolean(process.env.GEMINI_API_KEY)
        }
      });
    }

    if (req.method === 'POST') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
      const result = await writeCloudKeys({
        openai_key: body.openai_key,
        meta_key: body.meta_key,
        gemini_key: body.gemini_key
      });

      if (!result.configured) {
        return res.status(503).json({
          ok: false,
          configured: false,
          error: result.error
        });
      }

      return res.status(200).json({
        ok: true,
        configured: true,
        backend: result.backend,
        updated_at: result.keys.updated_at
      });
    }

    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Cloud keys sync failed' });
  }
};
