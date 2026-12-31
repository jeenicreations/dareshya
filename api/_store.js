/* =========================================================================
   DARESHYA — Shared Cloud Persistence Helper (Supabase / Firebase Firestore)
   Zero npm dependencies: uses native Node fetch against REST APIs.
   Single source of truth for `api_keys` across all devices.
   ========================================================================= */

const DEFAULT_FIREBASE_PROJECT_ID = 'dareshya-42407';
const DEFAULT_FIREBASE_API_KEY = 'AIzaSyDPTLUWuznyK0QE-NRBZL7FzfScTc88SjU';

function getBackendType() {
  if (process.env.SUPABASE_URL && (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY)) {
    return 'supabase';
  }
  if ((process.env.FIREBASE_PROJECT_ID || DEFAULT_FIREBASE_PROJECT_ID) && (process.env.FIREBASE_API_KEY || DEFAULT_FIREBASE_API_KEY)) {
    return 'firestore';
  }
  return null;
}

function getSupabaseHeaders() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;
  return {
    'Content-Type': 'application/json',
    apikey: key,
    Authorization: `Bearer ${key}`
  };
}

function getSupabaseEndpoint() {
  const base = String(process.env.SUPABASE_URL || '').replace(/\/+$/, '');
  return `${base}/rest/v1/api_keys`;
}

function getFirestoreDocUrl() {
  const projectId = process.env.FIREBASE_PROJECT_ID || DEFAULT_FIREBASE_PROJECT_ID;
  const apiKey = process.env.FIREBASE_API_KEY || DEFAULT_FIREBASE_API_KEY;
  return `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/config/api_keys?key=${encodeURIComponent(apiKey)}`;
}

async function readCloudKeys() {
  const backend = getBackendType();
  if (!backend) {
    return {
      configured: false,
      backend: null,
      keys: { openai_key: '', meta_key: '', gemini_key: '', updated_at: null }
    };
  }

  if (backend === 'supabase') {
    const res = await fetch(`${getSupabaseEndpoint()}?id=eq.default&select=openai_key,meta_key,gemini_key,updated_at`, {
      method: 'GET',
      headers: getSupabaseHeaders()
    });
    if (!res.ok) {
      const txt = await res.text().catch(() => '');
      throw new Error(`Supabase read failed (${res.status}): ${txt.slice(0, 140)}`);
    }
    const rows = await res.json();
    const row = Array.isArray(rows) && rows[0] ? rows[0] : {};
    return {
      configured: true,
      backend: 'supabase',
      keys: {
        openai_key: row.openai_key || '',
        meta_key: row.meta_key || '',
        gemini_key: row.gemini_key || '',
        updated_at: row.updated_at || null
      }
    };
  }

  // Firebase Firestore REST
  const res = await fetch(getFirestoreDocUrl(), { method: 'GET' });
  if (res.status === 404) {
    return {
      configured: true,
      backend: 'firestore',
      keys: { openai_key: '', meta_key: '', gemini_key: '', updated_at: null }
    };
  }
  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(`Firestore read failed (${res.status}): ${txt.slice(0, 140)}`);
  }
  const doc = await res.json();
  const f = doc.fields || {};
  return {
    configured: true,
    backend: 'firestore',
    keys: {
      openai_key: f.openai_key?.stringValue || '',
      meta_key: f.meta_key?.stringValue || '',
      gemini_key: f.gemini_key?.stringValue || '',
      updated_at: f.updated_at?.stringValue || null
    }
  };
}

async function writeCloudKeys({ openai_key, meta_key, gemini_key }) {
  const backend = getBackendType();
  if (!backend) {
    return {
      configured: false,
      backend: null,
      error: 'Cloud database not configured. Set SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY (or FIREBASE_PROJECT_ID + FIREBASE_API_KEY) in Vercel Environment Variables.'
    };
  }

  const now = new Date().toISOString();
  const payload = {
    openai_key: String(openai_key || '').trim(),
    meta_key: String(meta_key || '').trim(),
    gemini_key: String(gemini_key || '').trim(),
    updated_at: now
  };

  if (backend === 'supabase') {
    const res = await fetch(`${getSupabaseEndpoint()}?on_conflict=id`, {
      method: 'POST',
      headers: {
        ...getSupabaseHeaders(),
        Prefer: 'resolution=merge-duplicates,return=representation'
      },
      body: JSON.stringify([{ id: 'default', ...payload }])
    });
    if (!res.ok) {
      const txt = await res.text().catch(() => '');
      throw new Error(`Supabase write failed (${res.status}): ${txt.slice(0, 140)}`);
    }
    return { configured: true, backend: 'supabase', keys: payload };
  }

  // Firebase Firestore REST PATCH (upsert)
  const res = await fetch(getFirestoreDocUrl(), {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fields: {
        openai_key: { stringValue: payload.openai_key },
        meta_key: { stringValue: payload.meta_key },
        gemini_key: { stringValue: payload.gemini_key },
        updated_at: { stringValue: payload.updated_at }
      }
    })
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(`Firestore write failed (${res.status}): ${txt.slice(0, 140)}`);
  }
  return { configured: true, backend: 'firestore', keys: payload };
}

async function resolveProviderKey(provider) {
  // Single source of truth: centralized cloud DB first, then exact provider env var.
  // Never falls back to a different provider.
  let cloudKeys = { openai_key: '', meta_key: '', gemini_key: '' };
  try {
    const result = await readCloudKeys();
    cloudKeys = result.keys || cloudKeys;
  } catch {
    // Allow exact env var fallback if cloud read temporarily fails
  }

  if (provider === 'openai') {
    return cloudKeys.openai_key || process.env.OPENAI_API_KEY || '';
  }
  if (provider === 'meta') {
    return cloudKeys.meta_key || process.env.META_API_KEY || '';
  }
  if (provider === 'gemini') {
    return cloudKeys.gemini_key || process.env.GEMINI_API_KEY || '';
  }
  return '';
}

module.exports = {
  getBackendType,
  readCloudKeys,
  writeCloudKeys,
  resolveProviderKey
};
