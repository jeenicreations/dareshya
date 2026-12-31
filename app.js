/* =========================================================================
   DARESHYA (దరేషియా) — AI Reverse-Engineering Prompt Vault
   Zero-login localStorage vault · 100 dynamic categories · Multi-AI routing
   Zero-bloat video keyframe extraction · Kage motion & cursor system
   ========================================================================= */
(function () {
  'use strict';

  // =====================================================================
  // FIREBASE FIRESTORE CLOUD CONFIGURATION (Cross-Device Key Persistence)
  // Document path: api_keys/default
  // Fields: openai_key, meta_key, gemini_key, updated_at
  // =====================================================================
  const FIREBASE_CONFIG = {
    apiKey: 'AIzaSyDPTLUWuznyK0QE-NRBZL7FzfScTc88SjU',
    authDomain: 'dareshya-42407.firebaseapp.com',
    projectId: 'dareshya-42407',
    storageBucket: 'dareshya-42407.firebasestorage.app',
    messagingSenderId: '562082174336',
    appId: '1:562082174336:web:c6be10b6ebe08e7b09dd65',
    measurementId: 'G-Q4DEXHG8DX'
  };

  const FIRESTORE_KEYS_DOC_URL =
    `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(FIREBASE_CONFIG.projectId)}` +
    `/databases/(default)/documents/api_keys/default?key=${encodeURIComponent(FIREBASE_CONFIG.apiKey)}`;

  const STORAGE_KEYS = {
    prompts: 'dareshya_prompts_v1',
    catOrder: 'dareshya_cat_order_v1',
    apiKeys: 'dareshya_api_keys_v1'
  };

  // 6 Project Type Archetypes
  const PROJECT_TYPES = [
    { id: '3D Website', num: '01', desc: 'WebGL / Three.js spatial experiences, scroll cameras, shaders, and interactive 3D worlds.' },
    { id: '2D Website', num: '02', desc: 'Editorial layouts, kinetic typography, parallax storytelling, and interactive motion systems.' },
    { id: 'Static Website', num: '03', desc: 'Fast semantic brochures, portfolios, architectural showcases, and landing pages.' },
    { id: 'E-Commerce', num: '04', desc: 'High-conversion storefronts, lookbooks, product configurators, and checkout flows.' },
    { id: 'Mobile App', num: '05', desc: 'iOS & Android native or cross-platform interfaces, gesture flows, and micro-interactions.' },
    { id: 'Software / SaaS', num: '06', desc: 'Dashboards, developer tools, AI workspaces, analytics suites, and web applications.' }
  ];

  // 100 Distinct Global Business Categories
  const DEFAULT_CATEGORIES = [
    'Jewelry', 'Clothing & Fashion', 'Real Estate', 'Restaurants & Cafes', 'Architecture',
    'Fitness & Gym', 'Watches & Luxury', 'Footwear', 'Skincare & Beauty', 'Automotive',
    'Interior Design', 'Travel & Tourism', 'Hotels & Resorts', 'Fine Dining', 'Bakery & Pastry',
    'Coffee & Tea', 'Wine & Spirits', 'Perfume & Fragrance', 'Eyewear & Optics', 'Handbags & Leather',
    'Bridal & Couture', 'Streetwear', 'Activewear', 'Swimwear', 'Kids & Baby Apparel',
    'Home Decor', 'Furniture & Lighting', 'Ceramics & Pottery', 'Art Galleries', 'Museums & Culture',
    'Photography', 'Film & Cinema', 'Music & Audio', 'Gaming & Esports', 'Virtual Reality',
    'AI & Machine Learning', 'SaaS & Cloud', 'Cybersecurity', 'Fintech & Banking', 'Crypto & Web3',
    'Venture Capital', 'Legal Services', 'Accounting & Tax', 'Management Consulting', 'HR & Recruiting',
    'Marketing & Branding', 'Creative Agencies', 'PR & Media', 'Publishing & Books', 'News & Journalism',
    'Education & EdTech', 'Universities', 'Online Courses', 'Language Learning', 'Health & Wellness',
    'Hospitals & Clinics', 'Dental Care', 'Mental Health', 'Pharmacy & Biotech', 'Yoga & Meditation',
    'Spas & Retreats', 'Hair & Salon', 'Sports & Athletics', 'Outdoor & Camping', 'Cycling & Bikes',
    'Marine & Yachts', 'Aviation & Jets', 'Electric Vehicles', 'Logistics & Freight', 'Construction',
    'Energy & Solar', 'Sustainability & GreenTech', 'Agriculture & Organic', 'Pets & Veterinary', 'Florists & Botanicals',
    'Weddings & Events', 'Ticketing & Festivals', 'Nightlife & Clubs', 'Podcasts & Radio', 'Streaming & OTT',
    'Creator Economy', 'Non-Profit & Charity', 'Civic & Government', 'Smart Home & IoT', 'Consumer Electronics',
    'Robotics & Hardware', 'Manufacturing', '3D Printing', 'Biometrics & HealthTech', 'Insurance',
    'Telecom & 5G', 'Food Delivery', 'Grocery & Gourmet', 'Supplements & Nutrition', 'Toys & Collectibles',
    'Stationery & Print', 'Craft & Handmade', 'Coworking Spaces', 'Storage & Moving', 'Space & Aerospace'
  ];

  // State
  let prompts = loadJSON(STORAGE_KEYS.prompts, []);
  let categoryOrder = loadCategoryOrder();
  let apiKeys = loadJSON(STORAGE_KEYS.apiKeys, {
    meta: '',
    gemini: '',
    openai: '',
    cloudUrl: ''
  });

  const PROVIDER_META = {
    meta: { label: 'Meta', badgeClass: 'is-meta' },
    openai: { label: 'ChatGPT', badgeClass: 'is-openai' },
    gemini: { label: 'Gemini', badgeClass: 'is-gemini' }
  };

  // Temporary in-memory video keyframe only (original File/blob is discarded immediately)
  let pendingVideoKeyframe = null; // { dataUrl, name, dims, sizeKB }
  let selectedProvider = null; // Optional: 'meta' | 'openai' | 'gemini' | null
  let cloudEnvPresent = { meta: false, openai: false, gemini: false };
  let cloudConfigured = false;
  let selectedTypeFilter = null;
  let selectedCategoryFilter = null;
  let activeModalPromptId = null;

  // DOM Cache
  const el = {
    siteHeader: document.getElementById('siteHeader'),
    railFill: document.getElementById('railFill'),
    menuToggle: document.getElementById('menuToggle'),
    mobileDrawer: document.getElementById('mobileDrawer'),
    drawerBackdrop: document.getElementById('drawerBackdrop'),
    drawerClose: document.getElementById('drawerClose'),
    urlInput: document.getElementById('urlInput'),
    routeBadge: document.getElementById('routeBadge'),
    analyzeForm: document.getElementById('analyzeForm'),
    analyzeBtn: document.getElementById('analyzeBtn'),
    videoInput: document.getElementById('videoInput'),
    videoDropzone: document.getElementById('videoDropzone'),
    dropzoneTitle: document.getElementById('dropzoneTitle'),
    keyframePreview: document.getElementById('keyframePreview'),
    keyframeImg: document.getElementById('keyframeImg'),
    keyframeInfo: document.getElementById('keyframeInfo'),
    analyzeVideoBtn: document.getElementById('analyzeVideoBtn'),
    clearVideoBtn: document.getElementById('clearVideoBtn'),
    providerPills: document.getElementById('providerPills'),
    typeOverride: document.getElementById('typeOverride'),
    categoryOverride: document.getElementById('categoryOverride'),
    consoleStatus: document.getElementById('consoleStatus'),
    consoleStatusText: document.getElementById('consoleStatusText'),
    latestLinkBody: document.getElementById('latestLinkBody'),
    latestVideoBody: document.getElementById('latestVideoBody'),
    typesMosaic: document.getElementById('typesMosaic'),
    typeFilterPanel: document.getElementById('typeFilterPanel'),
    typeFilterTitle: document.getElementById('typeFilterTitle'),
    typePromptList: document.getElementById('typePromptList'),
    closeTypeFilter: document.getElementById('closeTypeFilter'),
    atlasGrid: document.getElementById('atlasGrid'),
    categorySearch: document.getElementById('categorySearch'),
    totalPromptCount: document.getElementById('totalPromptCount'),
    activeCategoryCount: document.getElementById('activeCategoryCount'),
    categoryFilterPanel: document.getElementById('categoryFilterPanel'),
    categoryFilterTitle: document.getElementById('categoryFilterTitle'),
    categoryPromptList: document.getElementById('categoryPromptList'),
    closeCategoryFilter: document.getElementById('closeCategoryFilter'),
    keysForm: document.getElementById('keysForm'),
    metaApiKey: document.getElementById('metaApiKey'),
    geminiApiKey: document.getElementById('geminiApiKey'),
    openaiApiKey: document.getElementById('openaiApiKey'),
    cloudServerUrl: document.getElementById('cloudServerUrl'),
    saveKeysBtn: document.getElementById('saveKeysBtn'),
    keysSyncStatus: document.getElementById('keysSyncStatus'),
    keysSyncStatusText: document.getElementById('keysSyncStatusText'),
    syncCloudBtn: document.getElementById('syncCloudBtn'),
    clearVaultBtn: document.getElementById('clearVaultBtn'),
    promptModal: document.getElementById('promptModal'),
    modalClose: document.getElementById('modalClose'),
    modalEyebrow: document.getElementById('modalEyebrow'),
    modalTitle: document.getElementById('modalTitle'),
    modalMedia: document.getElementById('modalMedia'),
    modalImg: document.getElementById('modalImg'),
    modalMetaRow: document.getElementById('modalMetaRow'),
    modalPromptText: document.getElementById('modalPromptText'),
    modalCopyBtn: document.getElementById('modalCopyBtn'),
    modalDeleteBtn: document.getElementById('modalDeleteBtn'),
    toastStack: document.getElementById('toastStack')
  };

  /* =====================================================================
     Storage Helpers
     ===================================================================== */
  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (err) {
      showToast('Storage quota reached. Delete older entries to free space.', 'error');
      console.warn('localStorage error:', err);
      return false;
    }
  }

  function loadCategoryOrder() {
    const saved = loadJSON(STORAGE_KEYS.catOrder, null);
    if (Array.isArray(saved) && saved.length === DEFAULT_CATEGORIES.length) {
      return saved;
    }
    return [...DEFAULT_CATEGORIES];
  }

  function promoteCategoryToTop(categoryName) {
    const idx = categoryOrder.indexOf(categoryName);
    if (idx > -1) {
      categoryOrder.splice(idx, 1);
    }
    categoryOrder.unshift(categoryName);
    saveJSON(STORAGE_KEYS.catOrder, categoryOrder);
  }

  /* =====================================================================
     Platform Detection & Routing
     ===================================================================== */
  function detectSourceRoute(rawUrl) {
    const u = (rawUrl || '').trim().toLowerCase();
    if (!u) return { platform: 'None', provider: null, label: 'Awaiting source', badgeClass: '' };
    if (u.includes('instagram.com') || u.includes('instagr.am')) {
      return { platform: 'Instagram', provider: 'meta', label: 'Route → Meta AI', badgeClass: 'is-meta' };
    }
    if (u.includes('facebook.com') || u.includes('fb.watch') || u.includes('fb.com')) {
      return { platform: 'Facebook', provider: 'meta', label: 'Route → Meta AI', badgeClass: 'is-meta' };
    }
    if (u.includes('youtube.com') || u.includes('youtu.be')) {
      return { platform: 'YouTube', provider: 'gemini', label: 'Route → Gemini', badgeClass: 'is-gemini' };
    }
    return { platform: 'Web URL', provider: 'openai', label: 'Route → OpenAI', badgeClass: 'is-openai' };
  }

  function extractYouTubeId(url) {
    try {
      const m = url.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([A-Za-z0-9_-]{11})/);
      return m ? m[1] : null;
    } catch {
      return null;
    }
  }

  function updateRouteBadge() {
    if (selectedProvider && PROVIDER_META[selectedProvider]) {
      const pm = PROVIDER_META[selectedProvider];
      el.routeBadge.textContent = `Locked → ${pm.label}`;
      el.routeBadge.className = 'console-route-badge ' + pm.badgeClass;
      return;
    }
    const info = detectSourceRoute(el.urlInput.value);
    el.routeBadge.textContent = info.label;
    el.routeBadge.className = 'console-route-badge' + (info.badgeClass ? ' ' + info.badgeClass : '');
  }

  function updateProviderPillsUI() {
    if (!el.providerPills) return;
    el.providerPills.querySelectorAll('.provider-pill').forEach((btn) => {
      const p = btn.getAttribute('data-provider');
      const active = p === selectedProvider;
      btn.classList.toggle('is-selected', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    updateRouteBadge();
  }

  function setKeysSyncStatus(message, mode) {
    if (!el.keysSyncStatus || !el.keysSyncStatusText) return;
    el.keysSyncStatus.className = 'keys-sync-status' + (mode ? ' is-' + mode : '');
    el.keysSyncStatusText.textContent = message;
  }

  async function fetchCloudKeysOnLoad() {
    setKeysSyncStatus('Loading keys from Firebase Firestore…', '');
    try {
      const res = await fetch(FIRESTORE_KEYS_DOC_URL, {
        method: 'GET',
        cache: 'no-store'
      });

      if (res.status === 404) {
        cloudConfigured = true;
        setKeysSyncStatus('Firestore connected — paste your keys and click Save Keys to sync across all devices.', 'warn');
        return;
      }

      if (!res.ok) {
        const errBody = await res.json().catch(() => null);
        const errMsg = errBody?.error?.message || `HTTP ${res.status} ${res.statusText}`;
        setKeysSyncStatus(`Firestore load error: ${errMsg}`, 'error');
        return;
      }

      const doc = await res.json();
      const f = doc.fields || {};
      cloudConfigured = true;

      // Firebase Firestore (api_keys/default) is the single source of truth
      apiKeys = {
        ...apiKeys,
        openai: f.openai_key?.stringValue || '',
        meta: f.meta_key?.stringValue || '',
        gemini: f.gemini_key?.stringValue || ''
      };
      saveJSON(STORAGE_KEYS.apiKeys, apiKeys);
      loadKeysIntoForm();

      const updatedAt = f.updated_at?.stringValue || null;
      const ts = updatedAt ? ` · Updated ${formatTime(updatedAt)}` : '';
      setKeysSyncStatus(`Synced across all devices via Firestore${ts}`, 'synced');
    } catch (err) {
      setKeysSyncStatus(`Firestore network error: ${err.message || 'Unable to reach Firebase'}`, 'error');
    }
  }

  /* =====================================================================
     Zero-Bloat Video Keyframe Extractor
     Extracts ONE high-resolution WebP/JPEG keyframe and immediately
     discards the original video blob from memory.
     ===================================================================== */
  function handleVideoFile(file) {
    if (!file) return;
    if (!file.type.startsWith('video/') && !/\.(mp4|webm|mov)$/i.test(file.name)) {
      showToast('Please select an MP4, WebM, or MOV video file.', 'error');
      return;
    }

    setStatus('Extracting single high-res keyframe…', 'loading');
    const objectUrl = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.preload = 'metadata';
    video.crossOrigin = 'anonymous';
    video.src = objectUrl;

    const cleanupVideo = () => {
      try {
        video.pause();
        video.removeAttribute('src');
        video.load();
      } catch {
        // ignore cleanup errors
      }
      URL.revokeObjectURL(objectUrl);
    };

    video.addEventListener('loadedmetadata', () => {
      const targetTime = Math.min(Math.max(video.duration * 0.18, 0.2), Math.max(0.2, video.duration - 0.1));
      try {
        video.currentTime = isFinite(targetTime) ? targetTime : 0;
      } catch {
        video.currentTime = 0;
      }
    }, { once: true });

    video.addEventListener('seeked', () => {
      try {
        const vw = video.videoWidth || 1280;
        const vh = video.videoHeight || 720;
        const maxW = 960;
        const scale = vw > maxW ? maxW / vw : 1;
        const cw = Math.round(vw * scale);
        const ch = Math.round(vh * scale);

        const canvas = document.createElement('canvas');
        canvas.width = cw;
        canvas.height = ch;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(video, 0, 0, cw, ch);

        let dataUrl = canvas.toDataURL('image/webp', 0.80);
        if (!dataUrl.startsWith('data:image/webp')) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.80);
        }

        const approxKB = Math.round((dataUrl.length * 3) / 4 / 1024);
        pendingVideoKeyframe = {
          dataUrl,
          name: file.name,
          dims: `${cw}×${ch}`,
          sizeKB: approxKB
        };

        // Immediately discard original video blob & clear file input
        cleanupVideo();
        el.videoInput.value = '';

        // Render preview
        el.keyframeImg.src = dataUrl;
        el.keyframeInfo.textContent = `${pendingVideoKeyframe.name} · ${pendingVideoKeyframe.dims} WebP · ~${approxKB} KB saved (original video blob discarded)`;
        el.keyframePreview.hidden = false;
        el.dropzoneTitle.textContent = 'Keyframe extracted — select another video to replace';
        el.routeBadge.textContent = 'Route → OpenAI Vision';
        el.routeBadge.className = 'console-route-badge is-openai';
        setStatus('Keyframe locked. Original video blob purged from memory.', 'success');
        showToast('Keyframe extracted. Original video discarded.', 'success');
      } catch (err) {
        cleanupVideo();
        setStatus('Could not extract frame from this video codec.', 'error');
        showToast('Video keyframe extraction failed.', 'error');
      }
    }, { once: true });

    video.addEventListener('error', () => {
      cleanupVideo();
      setStatus('Failed to decode video file in browser.', 'error');
      showToast('Unsupported video format.', 'error');
    }, { once: true });
  }

  function clearPendingVideo() {
    pendingVideoKeyframe = null;
    el.keyframePreview.hidden = true;
    el.keyframeImg.removeAttribute('src');
    el.dropzoneTitle.textContent = 'Upload Video File (MP4 / WebM / MOV)';
    updateRouteBadge();
    hideStatus();
  }

  /* =====================================================================
     Multi-AI Reverse-Engineering Engine
     Instructs the model to return strict JSON with a ready-to-use Build
     Prompt tailored for Gemini Antigravity.
     ===================================================================== */
  function buildSystemInstruction() {
    const typeList = PROJECT_TYPES.map((t) => t.id).join(', ');
    const catList = DEFAULT_CATEGORIES.join(', ');
    return [
      'You are DARESHYA, an expert frontend/WebGL architect and reverse-engineering analyst.',
      'Reverse-engineer the exact website or application shown or referenced (layout, hierarchy, color palette, typography, 3D WebGL scene/shaders, scroll-driven animations, images/videos, interactions, and mobile responsiveness) into a detailed, ready-to-use Build Prompt for Gemini Antigravity.',
      `Classify projectType into EXACTLY one of: ${typeList}.`,
      `Classify category into EXACTLY one of these 100 industries: ${catList}.`,
      'Respond ONLY with a valid JSON object with keys: "title" (short descriptive string), "projectType" (exact match), "category" (exact match), "prompt" (detailed multi-section Gemini Antigravity build prompt).'
    ].join('\n');
  }

  function parseAIResponse(rawText, fallbackTitle) {
    const cleaned = (rawText || '').replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim();
    try {
      const parsed = JSON.parse(cleaned);
      const validType = PROJECT_TYPES.some((t) => t.id === parsed.projectType) ? parsed.projectType : '2D Website';
      const validCat = DEFAULT_CATEGORIES.includes(parsed.category) ? parsed.category : DEFAULT_CATEGORIES[0];
      return {
        title: parsed.title || fallbackTitle,
        projectType: validType,
        category: validCat,
        prompt: parsed.prompt || rawText
      };
    } catch {
      return {
        title: fallbackTitle,
        projectType: '2D Website',
        category: DEFAULT_CATEGORIES[0],
        prompt: rawText
      };
    }
  }

  async function callServerProxy(provider, userText, imageDataUrl) {
    const res = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        provider,
        systemInstruction: buildSystemInstruction(),
        userText,
        imageDataUrl: imageDataUrl || null
      })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (String(data.error || '').startsWith('MISSING_SERVER_KEY:')) {
        throw new Error('MISSING_KEY:' + provider);
      }
      throw new Error(data.error || `Server proxy error ${res.status}`);
    }
    return data.raw || '';
  }

  async function callGemini(userText, imageDataUrl) {
    const key = apiKeys.gemini.trim();
    if (!key) throw new Error('MISSING_KEY:gemini');

    const parts = [{ text: buildSystemInstruction() + '\n\nTarget:\n' + userText }];
    if (imageDataUrl) {
      const m = imageDataUrl.match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/);
      if (m) {
        parts.push({ inline_data: { mime_type: m[1], data: m[2] } });
      }
    }

    const res = await fetch(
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
    if (!res.ok) {
      const errTxt = await res.text().catch(() => '');
      throw new Error(`Gemini API ${res.status}: ${errTxt.slice(0, 140) || res.statusText}`);
    }
    const data = await res.json();
    return data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  }

  async function callOpenAI(userText, imageDataUrl) {
    const key = apiKeys.openai.trim();
    if (!key) throw new Error('MISSING_KEY:openai');

    const userContent = [{ type: 'text', text: userText }];
    if (imageDataUrl) {
      userContent.push({ type: 'image_url', image_url: { url: imageDataUrl } });
    }

    const res = await fetch('https://api.openai.com/v1/chat/completions', {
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
          { role: 'system', content: buildSystemInstruction() },
          { role: 'user', content: userContent }
        ]
      })
    });
    if (!res.ok) {
      const errTxt = await res.text().catch(() => '');
      throw new Error(`OpenAI API ${res.status}: ${errTxt.slice(0, 140) || res.statusText}`);
    }
    const data = await res.json();
    return data?.choices?.[0]?.message?.content || '';
  }

  async function callMetaAI(userText) {
    const key = apiKeys.meta.trim();
    if (!key) throw new Error('MISSING_KEY:meta');

    const res = await fetch('https://api.llama.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${key}`
      },
      body: JSON.stringify({
        model: 'Llama-4-Maverick-17B-128E-Instruct-FP8',
        temperature: 0.4,
        messages: [
          { role: 'system', content: buildSystemInstruction() },
          { role: 'user', content: userText }
        ]
      })
    });
    if (!res.ok) {
      const errTxt = await res.text().catch(() => '');
      throw new Error(`Meta AI API ${res.status}: ${errTxt.slice(0, 140) || res.statusText}`);
    }
    const data = await res.json();
    return data?.choices?.[0]?.message?.content || '';
  }

  function handleMissingKey(provider) {
    const label = PROVIDER_META[provider]?.label || 'AI';
    const msg = `Please save your ${label} API key first.`;
    setStatus(msg, 'error');
    showToast(msg, 'gold');
    const keysSection = document.getElementById('keys');
    if (keysSection) keysSection.scrollIntoView({ behavior: 'smooth' });
    const inputMap = { meta: el.metaApiKey, gemini: el.geminiApiKey, openai: el.openaiApiKey };
    setTimeout(() => inputMap[provider]?.focus(), 600);
  }

  function hasKeyForProvider(provider) {
    return Boolean((apiKeys[provider] && apiKeys[provider].trim()) || cloudEnvPresent[provider]);
  }

  async function runStrictProviderCall(provider, promptInput, imageDataUrl) {
    // Strictly calls ONLY the chosen provider — never falls back to another provider.
    if (provider === 'meta') return callMetaAI(promptInput);
    if (provider === 'gemini') return callGemini(promptInput, imageDataUrl);
    if (provider === 'openai') return callOpenAI(promptInput, imageDataUrl);
    throw new Error(`Invalid provider: ${provider}`);
  }

  async function analyzeUrlSubmission(e) {
    e.preventDefault();
    const url = el.urlInput.value.trim();
    if (!url) {
      if (pendingVideoKeyframe) {
        return analyzeVideoSubmission();
      }
      showToast('Paste a URL or upload a video file first.', 'error');
      el.urlInput.focus();
      return;
    }

    const route = detectSourceRoute(url);
    // Strict single-API routing when user explicitly selects Meta / ChatGPT / Gemini
    const activeProvider = selectedProvider || route.provider;
    const providerLabel = PROVIDER_META[activeProvider]?.label || activeProvider;

    if (!hasKeyForProvider(activeProvider)) {
      handleMissingKey(activeProvider);
      return;
    }

    el.analyzeBtn.disabled = true;
    setStatus(`Processing ${route.platform} URL strictly via ${providerLabel}…`, 'loading');

    try {
      const promptInput = `Reverse-engineer this ${route.platform} website/showcase URL into a complete Gemini Antigravity build prompt:\n${url}`;
      const raw = await runStrictProviderCall(activeProvider, promptInput, null);

      const result = parseAIResponse(raw, `${route.platform} Reverse-Engineered Build`);
      const finalType = el.typeOverride.value || result.projectType;
      const finalCat = el.categoryOverride.value || result.category;

      let thumb = '';
      if (route.platform === 'YouTube') {
        const ytId = extractYouTubeId(url);
        if (ytId) thumb = `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`;
      }

      const entry = {
        id: 'p_' + Date.now(),
        kind: 'link',
        platform: route.platform,
        provider: activeProvider,
        providerLabel,
        source: url,
        title: result.title,
        projectType: finalType,
        category: finalCat,
        thumbnail: thumb,
        prompt: result.prompt,
        createdAt: new Date().toISOString()
      };

      saveNewPrompt(entry);
      el.urlInput.value = '';
      updateRouteBadge();
      setStatus(`Processed via ${providerLabel} · Saved to "${finalCat}" (#1)`, 'success');
      showToast(`Processed via ${providerLabel} & "${finalCat}" moved to top!`, 'success');
    } catch (err) {
      if (String(err.message).startsWith('MISSING_KEY:')) {
        handleMissingKey(err.message.split(':')[1]);
      } else {
        setStatus(`API error: ${err.message}`, 'error');
        showToast(err.message, 'error');
      }
    } finally {
      el.analyzeBtn.disabled = false;
    }
  }

  async function analyzeVideoSubmission() {
    if (!pendingVideoKeyframe) return;

    // Default to OpenAI for video if no explicit provider pill selected
    const activeProvider = selectedProvider || 'openai';
    const providerLabel = PROVIDER_META[activeProvider]?.label || activeProvider;

    if (!hasKeyForProvider(activeProvider)) {
      handleMissingKey(activeProvider);
      return;
    }

    el.analyzeVideoBtn.disabled = true;
    setStatus(`Analyzing extracted WebP keyframe strictly via ${providerLabel}…`, 'loading');

    try {
      const promptInput = `Reverse-engineer the exact website, WebGL 3D scene, typography, color palette, layout, and UI components shown in this extracted video keyframe (${pendingVideoKeyframe.name}) into a complete Gemini Antigravity build prompt.`;
      const raw = await runStrictProviderCall(activeProvider, promptInput, pendingVideoKeyframe.dataUrl);
      const result = parseAIResponse(raw, `Video · ${pendingVideoKeyframe.name}`);
      const finalType = el.typeOverride.value || result.projectType;
      const finalCat = el.categoryOverride.value || result.category;

      const entry = {
        id: 'v_' + Date.now(),
        kind: 'video',
        platform: 'Uploaded Video',
        provider: activeProvider,
        providerLabel,
        source: `${pendingVideoKeyframe.name} (${pendingVideoKeyframe.dims} WebP)`,
        title: result.title,
        projectType: finalType,
        category: finalCat,
        thumbnail: pendingVideoKeyframe.dataUrl,
        prompt: result.prompt,
        createdAt: new Date().toISOString()
      };

      saveNewPrompt(entry);
      clearPendingVideo();
      setStatus(`Processed via ${providerLabel} · Saved video prompt to "${finalCat}" (#1)`, 'success');
      showToast(`Processed via ${providerLabel} & "${finalCat}" moved to top!`, 'success');
    } catch (err) {
      if (String(err.message).startsWith('MISSING_KEY:')) {
        handleMissingKey(err.message.split(':')[1]);
      } else {
        setStatus(`API error: ${err.message}`, 'error');
        showToast(err.message, 'error');
      }
    } finally {
      if (el.analyzeVideoBtn) el.analyzeVideoBtn.disabled = false;
    }
  }

  function saveNewPrompt(entry) {
    prompts.unshift(entry);
    promoteCategoryToTop(entry.category);
    saveJSON(STORAGE_KEYS.prompts, prompts);
    renderAll();

    // Optional background sync to configured Google Cloud Server URL
    if (apiKeys.cloudUrl && apiKeys.cloudUrl.trim()) {
      syncEntryToCloud(entry);
    }
  }

  async function syncEntryToCloud(entry) {
    try {
      await fetch(apiKeys.cloudUrl.trim(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event: 'prompt_created', entry })
      });
    } catch (err) {
      console.warn('Optional cloud sync failed:', err);
    }
  }

  /* =====================================================================
     Rendering Functions
     ===================================================================== */
  function formatTime(iso) {
    try {
      const d = new Date(iso);
      return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) +
        ' · ' + d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  }

  function escapeHtml(str) {
    return String(str || '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function renderLatestCard(container, item, emptySigil, emptyTitle, emptyDesc) {
    if (!item) {
      container.innerHTML = `
        <div class="empty-state">
          <span class="empty-sigil" aria-hidden="true">${emptySigil}</span>
          <p class="empty-title">${escapeHtml(emptyTitle)}</p>
          <p class="empty-desc">${escapeHtml(emptyDesc)}</p>
        </div>`;
      return;
    }

    const mediaHtml = item.thumbnail
      ? `<img class="vault-card-thumb" src="${escapeHtml(item.thumbnail)}" alt="${escapeHtml(item.title)}" loading="lazy" />`
      : `<div class="vault-card-thumb-placeholder">${escapeHtml(item.platform)} · Antigravity Prompt</div>`;

    const providerBadge = item.providerLabel
      ? `<span class="tag tag-provider">Processed via ${escapeHtml(item.providerLabel)}</span>`
      : '';

    container.innerHTML = `
      ${mediaHtml}
      <div class="tag-row">
        <span class="tag tag-platform">${escapeHtml(item.platform)}</span>
        <span class="tag tag-type">${escapeHtml(item.projectType)}</span>
        <span class="tag tag-category">${escapeHtml(item.category)}</span>
        ${providerBadge}
      </div>
      <h3 class="vault-card-title">${escapeHtml(item.title)}</h3>
      <p class="vault-card-source">${escapeHtml(item.source)}</p>
      <p class="vault-card-excerpt">${escapeHtml(item.prompt)}</p>
      <div class="vault-card-foot">
        <span class="vault-card-time">${formatTime(item.createdAt)}</span>
        <div class="vault-card-btns">
          <button type="button" class="btn-ghost" data-view-id="${escapeHtml(item.id)}">View</button>
          <button type="button" class="cta cta-sm" data-copy-id="${escapeHtml(item.id)}">Copy Prompt</button>
        </div>
      </div>`;
  }

  function renderLatestFeed() {
    const latestLink = prompts.find((p) => p.kind === 'link');
    const latestVideo = prompts.find((p) => p.kind === 'video');
    renderLatestCard(
      el.latestLinkBody,
      latestLink,
      '空',
      'No link prompt stored yet',
      'Paste an Instagram, Facebook, YouTube, or web URL in Chapter 00 to generate your first Antigravity prompt.'
    );
    renderLatestCard(
      el.latestVideoBody,
      latestVideo,
      '影',
      'No video prompt stored yet',
      'Upload an MP4, WebM, or MOV in Chapter 00. Only one compressed WebP keyframe is retained.'
    );
  }

  function renderProjectTypes() {
    el.typesMosaic.innerHTML = PROJECT_TYPES.map((t) => {
      const count = prompts.filter((p) => p.projectType === t.id).length;
      const isSelected = selectedTypeFilter === t.id;
      return `
        <button type="button" class="type-tile ${isSelected ? 'is-selected' : ''}" data-type-id="${escapeHtml(t.id)}" role="listitem">
          <div class="type-tile-head">
            <span class="type-num">${t.num}</span>
            <span class="type-count ${count > 0 ? 'has-items' : ''}">${count}</span>
          </div>
          <div>
            <h3 class="type-name">${escapeHtml(t.id)}</h3>
            <p class="type-desc">${escapeHtml(t.desc)}</p>
          </div>
        </button>`;
    }).join('');

    if (selectedTypeFilter) {
      const filtered = prompts.filter((p) => p.projectType === selectedTypeFilter);
      el.typeFilterTitle.textContent = `${selectedTypeFilter} (${filtered.length})`;
      el.typePromptList.innerHTML = renderMiniPromptList(filtered);
      el.typeFilterPanel.hidden = false;
    } else {
      el.typeFilterPanel.hidden = true;
    }
  }

  function renderCategoriesAtlas() {
    const q = (el.categorySearch.value || '').trim().toLowerCase();
    const counts = {};
    for (const p of prompts) {
      counts[p.category] = (counts[p.category] || 0) + 1;
    }

    const activeCount = Object.keys(counts).length;
    el.totalPromptCount.textContent = String(prompts.length);
    el.activeCategoryCount.textContent = String(activeCount);

    const visibleCats = q
      ? categoryOrder.filter((name) => name.toLowerCase().includes(q))
      : categoryOrder;

    el.atlasGrid.innerHTML = visibleCats.map((name) => {
      const rank = categoryOrder.indexOf(name) + 1;
      const count = counts[name] || 0;
      const isSelected = selectedCategoryFilter === name;
      return `
        <button type="button" class="cat-cell ${count > 0 ? 'is-active' : ''} ${isSelected ? 'is-selected' : ''}" data-cat-name="${escapeHtml(name)}" role="listitem">
          <span class="cat-left">
            <span class="cat-rank">${String(rank).padStart(2, '0')}</span>
            <span class="cat-name">${escapeHtml(name)}</span>
          </span>
          ${count > 0 ? `<span class="cat-badge" title="${count} stored prompt(s)"><span class="cat-badge-dot" aria-hidden="true"></span>${count}</span>` : ''}
        </button>`;
    }).join('');

    if (selectedCategoryFilter) {
      const filtered = prompts.filter((p) => p.category === selectedCategoryFilter);
      el.categoryFilterTitle.textContent = `${selectedCategoryFilter} (${filtered.length})`;
      el.categoryPromptList.innerHTML = renderMiniPromptList(filtered);
      el.categoryFilterPanel.hidden = false;
    } else {
      el.categoryFilterPanel.hidden = true;
    }
  }

  function renderMiniPromptList(list) {
    if (!list.length) {
      return `<p class="empty-desc">No prompts stored in this filter yet.</p>`;
    }
    return list.map((item) => `
      <article class="mini-prompt-card">
        ${item.thumbnail ? `<img src="${escapeHtml(item.thumbnail)}" alt="${escapeHtml(item.title)}" loading="lazy" />` : ''}
        <div class="tag-row">
          <span class="tag tag-platform">${escapeHtml(item.platform)}</span>
          <span class="tag tag-type">${escapeHtml(item.projectType)}</span>
          ${item.providerLabel ? `<span class="tag tag-provider">Processed via ${escapeHtml(item.providerLabel)}</span>` : ''}
        </div>
        <h4 class="vault-card-title">${escapeHtml(item.title)}</h4>
        <p class="vault-card-time">${formatTime(item.createdAt)}</p>
        <div class="vault-card-btns">
          <button type="button" class="btn-ghost" data-view-id="${escapeHtml(item.id)}">View</button>
          <button type="button" class="cta cta-sm" data-copy-id="${escapeHtml(item.id)}">Copy</button>
        </div>
      </article>`).join('');
  }

  function populateCategoryOverride() {
    el.categoryOverride.innerHTML = '<option value="">Auto-classify (100)</option>' +
      DEFAULT_CATEGORIES.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
  }

  function renderAll() {
    renderLatestFeed();
    renderProjectTypes();
    renderCategoriesAtlas();
  }

  /* =====================================================================
     Clipboard, Status & Toast Notifications
     ===================================================================== */
  async function copyPromptById(id) {
    const item = prompts.find((p) => p.id === id);
    if (!item) return;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(item.prompt);
      } else {
        const ta = document.createElement('textarea');
        ta.value = item.prompt;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      showToast('Copied Gemini Antigravity prompt to clipboard.', 'success');
    } catch {
      showToast('Unable to copy automatically — open View to copy manually.', 'error');
    }
  }

  function setStatus(text, mode) {
    el.consoleStatus.hidden = false;
    el.consoleStatus.className = 'console-status' + (mode === 'error' ? ' is-error' : mode === 'success' ? ' is-success' : '');
    el.consoleStatusText.textContent = text;
  }

  function hideStatus() {
    el.consoleStatus.hidden = true;
  }

  function showToast(message, type) {
    const node = document.createElement('div');
    node.className = 'toast' + (type === 'success' ? ' is-success' : type === 'gold' ? ' is-gold' : '');
    node.textContent = message;
    el.toastStack.appendChild(node);
    setTimeout(() => {
      node.style.opacity = '0';
      node.style.transform = 'translateY(8px)';
      node.style.transition = 'opacity 0.25s ease, transform 0.25s ease';
      setTimeout(() => node.remove(), 260);
    }, 3400);
  }

  /* =====================================================================
     Modal Logic
     ===================================================================== */
  function openPromptModal(id) {
    const item = prompts.find((p) => p.id === id);
    if (!item) return;
    activeModalPromptId = id;
    el.modalEyebrow.textContent = `${item.platform} · ${formatTime(item.createdAt)}`;
    el.modalTitle.textContent = item.title;
    if (item.thumbnail) {
      el.modalImg.src = item.thumbnail;
      el.modalMedia.hidden = false;
    } else {
      el.modalMedia.hidden = true;
    }
    el.modalMetaRow.innerHTML = `
      <span class="tag tag-type">${escapeHtml(item.projectType)}</span>
      <span class="tag tag-category">${escapeHtml(item.category)}</span>
      ${item.providerLabel ? `<span class="tag tag-provider">Processed via ${escapeHtml(item.providerLabel)}</span>` : ''}
      <span class="tag">${escapeHtml(item.source)}</span>`;
    el.modalPromptText.textContent = item.prompt;
    el.promptModal.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closePromptModal() {
    activeModalPromptId = null;
    el.promptModal.hidden = true;
    document.body.style.overflow = '';
  }

  /* =====================================================================
     Kage Motion, Progress Rail, Mobile Drawer & Custom Ring Cursor
     ===================================================================== */
  function initWordReveals() {
    const headings = document.querySelectorAll('.reveal-words');
    headings.forEach((h) => {
      const words = h.textContent.trim().split(/\s+/);
      h.innerHTML = words.map((w, i) =>
        `<span class="w-mask"><span class="w-inner" style="transition-delay:${i * 55}ms">${escapeHtml(w)}</span></span>`
      ).join('');
    });

    const targets = document.querySelectorAll('.reveal-words, .reveal-fade');
    if (!('IntersectionObserver' in window)) {
      targets.forEach((t) => t.classList.add('is-visible'));
      return;
    }

    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.14 });

    targets.forEach((t) => io.observe(t));
  }

  function initScrollChrome() {
    const railLinks = document.querySelectorAll('.rail-steps a');
    const sections = document.querySelectorAll('main section[data-chapter]');

    const onScroll = () => {
      const y = window.scrollY;
      el.siteHeader.classList.toggle('is-scrolled', y > 36);

      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const pct = Math.min(100, Math.max(0, (y / max) * 100));
      el.railFill.style.height = pct + '%';

      let activeChap = '00';
      sections.forEach((sec) => {
        const rect = sec.getBoundingClientRect();
        if (rect.top <= window.innerHeight * 0.42) {
          activeChap = sec.getAttribute('data-chapter');
        }
      });
      railLinks.forEach((a) => {
        a.classList.toggle('is-active', a.getAttribute('data-chapter') === activeChap);
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  function initMobileDrawer() {
    const setOpen = (open) => {
      el.mobileDrawer.classList.toggle('is-open', open);
      el.drawerBackdrop.classList.toggle('is-open', open);
      el.menuToggle.setAttribute('aria-expanded', String(open));
      el.mobileDrawer.setAttribute('aria-hidden', String(!open));
      document.body.style.overflow = open ? 'hidden' : '';
    };
    el.menuToggle.addEventListener('click', () => setOpen(true));
    el.drawerClose.addEventListener('click', () => setOpen(false));
    el.drawerBackdrop.addEventListener('click', () => setOpen(false));
    el.mobileDrawer.querySelectorAll('a').forEach((a) => {
      a.addEventListener('click', () => setOpen(false));
    });
  }

  function initCustomCursor() {
    if (!window.matchMedia || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const ring = document.getElementById('cursor-ring');
    const dot = document.getElementById('cursor-dot');
    if (!ring || !dot) return;

    document.body.classList.add('has-custom-cursor');
    let rx = -100, ry = -100, tx = -100, ty = -100;

    window.addEventListener('pointermove', (e) => {
      tx = e.clientX;
      ty = e.clientY;
      dot.style.left = tx + 'px';
      dot.style.top = ty + 'px';
    }, { passive: true });

    document.addEventListener('pointerover', (e) => {
      const hit = e.target.closest('a, button, label, select, input');
      ring.classList.toggle('is-hover', !!hit);
      dot.classList.toggle('is-hover', !!hit);
    });

    const tick = () => {
      rx += (tx - rx) * 0.16;
      ry += (ty - ry) * 0.16;
      ring.style.left = rx + 'px';
      ring.style.top = ry + 'px';
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /* =====================================================================
     Event Wiring & Boot
     ===================================================================== */
  function loadKeysIntoForm() {
    el.metaApiKey.value = apiKeys.meta || '';
    el.geminiApiKey.value = apiKeys.gemini || '';
    el.openaiApiKey.value = apiKeys.openai || '';
    el.cloudServerUrl.value = apiKeys.cloudUrl || '';
  }

  function bindEvents() {
    el.urlInput.addEventListener('input', updateRouteBadge);
    el.analyzeForm.addEventListener('submit', analyzeUrlSubmission);

    // Optional AI Provider Selector Pills (toggle on/off)
    if (el.providerPills) {
      el.providerPills.addEventListener('click', (e) => {
        const pill = e.target.closest('.provider-pill');
        if (!pill) return;
        const p = pill.getAttribute('data-provider');
        selectedProvider = selectedProvider === p ? null : p;
        updateProviderPillsUI();
      });
    }

    el.videoInput.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (file) handleVideoFile(file);
    });

    el.videoDropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      el.videoDropzone.classList.add('is-dragover');
    });
    el.videoDropzone.addEventListener('dragleave', () => {
      el.videoDropzone.classList.remove('is-dragover');
    });
    el.videoDropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      el.videoDropzone.classList.remove('is-dragover');
      const file = e.dataTransfer?.files?.[0];
      if (file) handleVideoFile(file);
    });

    el.analyzeVideoBtn.addEventListener('click', analyzeVideoSubmission);
    el.clearVideoBtn.addEventListener('click', clearPendingVideo);

    el.categorySearch.addEventListener('input', renderCategoriesAtlas);

    // Delegated clicks for prompt view/copy, type tiles, category cells
    document.addEventListener('click', (e) => {
      const viewBtn = e.target.closest('[data-view-id]');
      if (viewBtn) {
        openPromptModal(viewBtn.getAttribute('data-view-id'));
        return;
      }
      const copyBtn = e.target.closest('[data-copy-id]');
      if (copyBtn) {
        copyPromptById(copyBtn.getAttribute('data-copy-id'));
        return;
      }
      const typeTile = e.target.closest('[data-type-id]');
      if (typeTile) {
        const id = typeTile.getAttribute('data-type-id');
        selectedTypeFilter = selectedTypeFilter === id ? null : id;
        renderProjectTypes();
        return;
      }
      const catCell = e.target.closest('[data-cat-name]');
      if (catCell) {
        const name = catCell.getAttribute('data-cat-name');
        selectedCategoryFilter = selectedCategoryFilter === name ? null : name;
        renderCategoriesAtlas();
        if (selectedCategoryFilter) {
          el.categoryFilterPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
        return;
      }
      const visBtn = e.target.closest('.toggle-vis');
      if (visBtn) {
        const target = document.getElementById(visBtn.getAttribute('data-target'));
        if (target) {
          const isPass = target.type === 'password';
          target.type = isPass ? 'text' : 'password';
          visBtn.textContent = isPass ? 'Hide' : 'Show';
        }
      }
    });

    el.closeTypeFilter.addEventListener('click', () => {
      selectedTypeFilter = null;
      renderProjectTypes();
    });
    el.closeCategoryFilter.addEventListener('click', () => {
      selectedCategoryFilter = null;
      renderCategoriesAtlas();
    });

    // Save API Keys directly to Firebase Firestore (api_keys/default)
    el.keysForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const nextKeys = {
        meta: el.metaApiKey.value.trim(),
        gemini: el.geminiApiKey.value.trim(),
        openai: el.openaiApiKey.value.trim(),
        cloudUrl: el.cloudServerUrl.value.trim()
      };

      const btnLabel = el.saveKeysBtn ? el.saveKeysBtn.querySelector('.cta-label') : null;
      if (el.saveKeysBtn) el.saveKeysBtn.disabled = true;
      if (btnLabel) btnLabel.textContent = 'Saving…';

      apiKeys = nextKeys;
      saveJSON(STORAGE_KEYS.apiKeys, apiKeys);

      const now = new Date().toISOString();
      try {
        const res = await fetch(FIRESTORE_KEYS_DOC_URL, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fields: {
              openai_key: { stringValue: nextKeys.openai },
              meta_key: { stringValue: nextKeys.meta },
              gemini_key: { stringValue: nextKeys.gemini },
              updated_at: { stringValue: now }
            }
          })
        });

        if (!res.ok) {
          const errBody = await res.json().catch(() => null);
          const errMsg = errBody?.error?.message || `HTTP ${res.status} ${res.statusText}`;
          setKeysSyncStatus(`Save failed: ${errMsg}`, 'error');
          showToast(`Firestore save failed: ${errMsg}`, 'error');
          return;
        }

        cloudConfigured = true;
        setKeysSyncStatus(`Saved & synced across all devices · Updated ${formatTime(now)}`, 'synced');
        showToast('Saved & synced across all devices', 'success');
      } catch (err) {
        const errMsg = `Network error saving to Firestore: ${err.message || 'Check connection'}`;
        setKeysSyncStatus(errMsg, 'error');
        showToast(errMsg, 'error');
      } finally {
        if (el.saveKeysBtn) el.saveKeysBtn.disabled = false;
        if (btnLabel) btnLabel.textContent = 'Save Keys';
      }
    });

    // Manual Cloud Sync
    el.syncCloudBtn.addEventListener('click', async () => {
      const url = el.cloudServerUrl.value.trim();
      if (!url) {
        showToast('Enter a Google Cloud Server Endpoint URL first.', 'gold');
        el.cloudServerUrl.focus();
        return;
      }
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ event: 'full_sync', prompts, categoryOrder })
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        showToast('Vault synced to Google Cloud Server.', 'success');
      } catch (err) {
        showToast(`Cloud sync failed: ${err.message}`, 'error');
      }
    });

    // Reset Local Vault
    el.clearVaultBtn.addEventListener('click', () => {
      if (!confirm('Reset all stored prompts and restore default 100-category order? API keys will be kept.')) return;
      prompts = [];
      categoryOrder = [...DEFAULT_CATEGORIES];
      selectedTypeFilter = null;
      selectedCategoryFilter = null;
      saveJSON(STORAGE_KEYS.prompts, prompts);
      saveJSON(STORAGE_KEYS.catOrder, categoryOrder);
      renderAll();
      showToast('Local vault reset to clean state.', 'gold');
    });

    // Modal Controls
    el.modalClose.addEventListener('click', closePromptModal);
    el.promptModal.addEventListener('click', (e) => {
      if (e.target === el.promptModal) closePromptModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !el.promptModal.hidden) closePromptModal();
    });
    el.modalCopyBtn.addEventListener('click', () => {
      if (activeModalPromptId) copyPromptById(activeModalPromptId);
    });
    el.modalDeleteBtn.addEventListener('click', () => {
      if (!activeModalPromptId) return;
      prompts = prompts.filter((p) => p.id !== activeModalPromptId);
      saveJSON(STORAGE_KEYS.prompts, prompts);
      closePromptModal();
      renderAll();
      showToast('Prompt deleted from vault.', 'gold');
    });
  }

  function init() {
    populateCategoryOverride();
    loadKeysIntoForm();
    updateProviderPillsUI();
    renderAll();
    bindEvents();
    initWordReveals();
    initScrollChrome();
    initMobileDrawer();
    initCustomCursor();
    fetchCloudKeysOnLoad();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
