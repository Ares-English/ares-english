(function () {
  'use strict';

  const SAVE_KEY = 'ares_english_tutor_save_v1';
  const API_TEXT_TIMEOUT_MS = 7000;
  const API_AUDIO_TIMEOUT_MS = 14000;
  const LEVELS = ['A1+', 'A2', 'A2+', 'B1-', 'B1', 'B1+'];

  const DEFAULT_SAVE = {
    version: 1,
    apiKey: '',
    model: 'gemini-3.5-flash-lite',
    tutorName: 'Ares',
    tutorStyle: 'warm',
    speechRate: 0.88,
    accent: 'en-US',
    voiceName: '',
    aiTtsEnabled: true,
    aiVoiceName: 'Sulafat',
    autoSpeak: true,
    hfSeconds: 8,
    currentScenarioId: 'daily_chat',
    adaptiveLevelIdx: 0,
    comfortStreak: 0,
    totalTurns: 0,
    scenarioTurnMap: {},
    wordMemory: {},
    offlineVault: [],
    chatHistory: [],
    lastSavedAt: null
  };

  // Runtime state
  let state = loadSave();
  let currentMode = 'offline'; // 'online' | 'offline' | 'switching'
  let isBusy = false;
  let wordFilter = 'all';
  let activeMirrorWord = null;
  let mirrorAudioUrl = null;
  let mirrorRecorder = null;
  let mirrorChunks = [];

  // Main chat audio recorder
  let mediaRecorder = null;
  let audioChunks = [];
  let recordTimer = null;
  let recordSeconds = 0;
  let recordCanceled = false;
  let englishVoices = [];
  let handsFreeActive = false;
  let handsFreeTimer = null;
  let audioCtx = null;
  let lastAnnouncedNetMode = null;

  // DOM refs
  const el = {
    tutorAvatar: document.getElementById('tutorAvatar'),
    tutorNameLabel: document.getElementById('tutorNameLabel'),
    levelBadge: document.getElementById('levelBadge'),
    modePill: document.getElementById('modePill'),
    modeText: document.getElementById('modeText'),
    scenarioTag: document.getElementById('scenarioTag'),
    wordCountBadge: document.getElementById('wordCountBadge'),
    ribbonText: document.getElementById('ribbonText'),
    progressFill: document.getElementById('progressFill'),
    chatArea: document.getElementById('chatArea'),
    chipStrip: document.getElementById('chipStrip'),
    msgInput: document.getElementById('msgInput'),
    btnSend: document.getElementById('btnSend'),
    btnMic: document.getElementById('btnMic'),
    inputRow: document.getElementById('inputRow'),
    recordingBar: document.getElementById('recordingBar'),
    recLabel: document.getElementById('recLabel'),
    btnCancelRec: document.getElementById('btnCancelRec'),
    btnStopSendRec: document.getElementById('btnStopSendRec'),
    composerHint: document.getElementById('composerHint'),
    toast: document.getElementById('toast'),

    btnSoundToggle: document.getElementById('btnSoundToggle'),
    soundToggleIcon: document.getElementById('soundToggleIcon'),
    btnHandsFree: document.getElementById('btnHandsFree'),
    handsFreeBanner: document.getElementById('handsFreeBanner'),
    hfStatusText: document.getElementById('hfStatusText'),
    btnStopHandsFree: document.getElementById('btnStopHandsFree'),
    btnScenarios: document.getElementById('btnScenarios'),
    btnWords: document.getElementById('btnWords'),
    btnSettings: document.getElementById('btnSettings'),
    btnQuickRestart: document.getElementById('btnQuickRestart'),

    sheetBackdrop: document.getElementById('sheetBackdrop'),
    sheetScenarios: document.getElementById('sheetScenarios'),
    sheetWords: document.getElementById('sheetWords'),
    sheetSettings: document.getElementById('sheetSettings'),
    scenarioList: document.getElementById('scenarioList'),
    wordStats: document.getElementById('wordStats'),
    wordFilters: document.getElementById('wordFilters'),
    wordList: document.getElementById('wordList'),

    apiKeyInput: document.getElementById('apiKeyInput'),
    modelSelect: document.getElementById('modelSelect'),
    btnTestApi: document.getElementById('btnTestApi'),
    apiStatusLine: document.getElementById('apiStatusLine'),
    tutorNameInput: document.getElementById('tutorNameInput'),
    tutorStyleSelect: document.getElementById('tutorStyleSelect'),
    accentSelect: document.getElementById('accentSelect'),
    aiTtsToggle: document.getElementById('aiTtsToggle'),
    aiVoiceSelect: document.getElementById('aiVoiceSelect'),
    btnPreviewAiVoice: document.getElementById('btnPreviewAiVoice'),
    ttsCacheInfoLine: document.getElementById('ttsCacheInfoLine'),
    btnPrefetchScenarioTts: document.getElementById('btnPrefetchScenarioTts'),
    btnClearTtsCache: document.getElementById('btnClearTtsCache'),
    voiceSelect: document.getElementById('voiceSelect'),
    btnPreviewVoice: document.getElementById('btnPreviewVoice'),
    speechRateSelect: document.getElementById('speechRateSelect'),
    autoSpeakToggle: document.getElementById('autoSpeakToggle'),
    hfSecondsSelect: document.getElementById('hfSecondsSelect'),
    btnTestVoice: document.getElementById('btnTestVoice'),
    vaultInfoLine: document.getElementById('vaultInfoLine'),
    saveTimeInfo: document.getElementById('saveTimeInfo'),
    btnManualSave: document.getElementById('btnManualSave'),
    btnExportSave: document.getElementById('btnExportSave'),
    btnImportSave: document.getElementById('btnImportSave'),
    btnResetSave: document.getElementById('btnResetSave'),
    importFileInput: document.getElementById('importFileInput'),
    btnSaveSettings: document.getElementById('btnSaveSettings'),

    mirrorModal: document.getElementById('mirrorModal'),
    mirrorWord: document.getElementById('mirrorWord'),
    mirrorTip: document.getElementById('mirrorTip'),
    btnCloseMirror: document.getElementById('btnCloseMirror'),
    btnMirrorPlayModel: document.getElementById('btnMirrorPlayModel'),
    btnMirrorRecord: document.getElementById('btnMirrorRecord'),
    mirrorPlaybackBox: document.getElementById('mirrorPlaybackBox'),
    btnMirrorPlayMine: document.getElementById('btnMirrorPlayMine'),
    mirrorFeedback: document.getElementById('mirrorFeedback')
  };

  // --- Storage helpers (append-only safe merge) ---
  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return cloneDefault();
      const parsed = JSON.parse(raw);
      return mergeSave(parsed);
    } catch (e) {
      return cloneDefault();
    }
  }

  function cloneDefault() {
    return JSON.parse(JSON.stringify(DEFAULT_SAVE));
  }

  function mergeSave(raw) {
    const base = cloneDefault();
    if (!raw || typeof raw !== 'object') return base;
    Object.keys(base).forEach((k) => {
      if (raw[k] !== undefined && raw[k] !== null) {
        if (k === 'wordMemory' && typeof raw[k] === 'object') {
          base.wordMemory = raw[k];
        } else if (k === 'scenarioTurnMap' && typeof raw[k] === 'object') {
          base.scenarioTurnMap = raw[k];
        } else if (k === 'offlineVault' && Array.isArray(raw[k])) {
          base.offlineVault = raw[k].slice(-200);
        } else if (k === 'chatHistory' && Array.isArray(raw[k])) {
          base.chatHistory = raw[k].slice(-80);
        } else {
          base[k] = raw[k];
        }
      }
    });
    if (base.model === 'gemini-2.5-flash' || base.model === 'gemini-2.0-flash') {
      base.model = 'gemini-3.5-flash-lite';
    }
    return base;
  }

  function persistSave(showNotice) {
    state.lastSavedAt = new Date().toISOString();
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
      updateSaveTimeLabel();
      if (showNotice) showToast('✅ 進度已存檔於手機本機');
    } catch (e) {
      if (showNotice) showToast('⚠️ 存檔失敗，請改用「匯出備份」');
    }
  }

  function saveLineToOfflineVault(result) {
    if (!result || !result.reply || result.source !== 'ai') return;
    if (!Array.isArray(state.offlineVault)) state.offlineVault = [];
    const norm = result.reply.trim().toLowerCase();
    if (norm.length < 8) return;
    const exists = state.offlineVault.some((item) => (item.reply || '').trim().toLowerCase() === norm);
    if (exists) return;

    state.offlineVault.push({
      reply: result.reply,
      simpleExplain: result.simpleExplain || '',
      zhHint: result.zhHint || '',
      focusWords: Array.isArray(result.focusWords) ? result.focusWords : [],
      pronounce: result.pronounce && result.pronounce.word ? result.pronounce : null,
      chips: Array.isArray(result.chips) ? result.chips.slice(0, 3) : [],
      scenarioId: state.currentScenarioId || 'daily_chat',
      savedAt: Date.now(),
      replayCount: 0,
      struggled: false
    });

    // Keep up to 200 items, preferring to drop oldest non-struggled items first
    if (state.offlineVault.length > 200) {
      const dropIdx = state.offlineVault.findIndex((item) => !item.struggled);
      state.offlineVault.splice(dropIdx >= 0 ? dropIdx : 0, 1);
    }
    updateVaultInfoLabel();
  }

  function markVaultLineStruggled(replyText) {
    if (!Array.isArray(state.offlineVault) || !replyText) return;
    const norm = replyText.trim().toLowerCase();
    const hit = state.offlineVault.find((item) => (item.reply || '').trim().toLowerCase() === norm);
    if (hit) hit.struggled = true;
  }

  function pickFromOfflineVault() {
    if (!Array.isArray(state.offlineVault) || state.offlineVault.length === 0) return null;
    const sorted = [...state.offlineVault].sort((a, b) => {
      if (Boolean(b.struggled) !== Boolean(a.struggled)) return b.struggled ? 1 : -1;
      return (a.replayCount || 0) - (b.replayCount || 0);
    });
    const pick = sorted[0];
    if (!pick) return null;
    pick.replayCount = (pick.replayCount || 0) + 1;
    return {
      reply: pick.reply,
      simpleExplain: pick.simpleExplain || pick.reply,
      zhHint: pick.zhHint || '',
      focusWords: pick.focusWords || [],
      pronounce: pick.pronounce || null,
      chips: pick.chips && pick.chips.length ? pick.chips : ['Let us try another one!', 'Can you say it slowly?'],
      source: 'vault'
    };
  }

  function updateVaultInfoLabel() {
    if (!el.vaultInfoLine) return;
    const count = Array.isArray(state.offlineVault) ? state.offlineVault.length : 0;
    const struggled = Array.isArray(state.offlineVault)
      ? state.offlineVault.filter((i) => i.struggled).length
      : 0;
    el.vaultInfoLine.textContent = `📚 專屬離線句庫：已累積 ${count} / 200 句（曾卡住優先重溫 ${struggled} 句）`;
  }

  function updateSaveTimeLabel() {
    updateVaultInfoLabel();
    if (!state.lastSavedAt) {
      el.saveTimeInfo.textContent = '上次自動存檔：尚未紀錄';
      return;
    }
    const d = new Date(state.lastSavedAt);
    const fmt = d.toLocaleString('zh-TW', {
      month: 'numeric',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
    el.saveTimeInfo.textContent = `上次自動存檔：${fmt}`;
  }

  // --- Toast ---
  let toastTimer = null;
  function showToast(msg, duration = 2600) {
    el.toast.textContent = msg;
    el.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.toast.classList.remove('show');
    }, duration);
  }

  // --- Network & Mode Indicator ---
  function evaluateBaselineMode() {
    const canTryAI = navigator.onLine && Boolean((state.apiKey || '').trim());
    setMode(canTryAI ? 'online' : 'offline');
  }

  function setMode(mode, customText) {
    currentMode = mode;
    el.modePill.classList.remove('mode-online', 'mode-offline', 'mode-switching');
    if (mode === 'online') {
      el.modePill.classList.add('mode-online');
      el.modeText.textContent = customText || 'AI 即時外師';
    } else if (mode === 'switching') {
      el.modePill.classList.add('mode-switching');
      el.modeText.textContent = customText || '自動切換中…';
    } else {
      el.modePill.classList.add('mode-offline');
      el.modeText.textContent = customText || (state.apiKey ? '離線守護中' : '離線情境版');
    }
  }

  function announceModeInHeadphones(nextMode) {
    if (!handsFreeActive || state.autoSpeak === false) return;
    if (lastAnnouncedNetMode === nextMode) return;
    lastAnnouncedNetMode = nextMode;
    if (nextMode === 'offline') {
      playSoftBeep();
      speakText('Signal dropped. Switching to offline practice mode.', 0.92);
    } else if (nextMode === 'online') {
      playSoftBeep();
      speakText('Back online. Live A I tutor is ready!', 0.92);
    }
  }

  window.addEventListener('online', () => {
    evaluateBaselineMode();
    if (state.apiKey) {
      showToast('📶 網路已恢復！下一句自動接回 AI 外師');
      announceModeInHeadphones('online');
    }
  });

  window.addEventListener('offline', () => {
    setMode('offline', '離線守護中');
    showToast('🚇 訊號中斷，已自動切為離線守護模式');
    announceModeInHeadphones('offline');
  });

  // --- Speech Synthesis (TTS) ---
  const NOVELTY_VOICE_RE = /Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Fred|Good News|Jester|Organ|Superstar|Trinoids|Whisper|Wobble|Zarvox|Junior|Kathy|Ralph/i;
  const PREFERRED_VOICE_RE = /Ava|Zoe|Allison|Samantha|Aaron|Nicky|Daniel|Karen|Moira|Siri|Enhanced|Premium/i;

  function voiceScore(v) {
    const name = v.name || '';
    const uri = v.voiceURI || '';
    let score = 0;
    if (/Premium/i.test(name) || /premium/i.test(uri)) score += 50;
    if (/Enhanced/i.test(name) || /enhanced/i.test(uri)) score += 40;
    if (/Natural|Neural/i.test(name) || /natural|neural/i.test(uri)) score += 35;
    if (PREFERRED_VOICE_RE.test(name)) score += 20;
    if (v.localService) score += 10;
    if (/compact/i.test(uri)) score -= 5;
    if (NOVELTY_VOICE_RE.test(name)) score -= 100;
    return score;
  }

  function loadVoices() {
    if (!('speechSynthesis' in window)) return;
    const all = window.speechSynthesis.getVoices() || [];
    const sorted = all
      .filter((v) => /^en(-|_)/i.test(v.lang))
      .sort((a, b) => voiceScore(b) - voiceScore(a) || (a.name || '').localeCompare(b.name || ''));

    // Dedupe duplicate entries returned by iOS Safari (same name + lang)
    const seen = new Set();
    englishVoices = sorted.filter((v) => {
      const key = `${(v.name || '').trim().toLowerCase()}|${(v.lang || '').replace('_', '-').toLowerCase()}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  if ('speechSynthesis' in window) {
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }

  function populateVoiceOptions() {
    if (!el.voiceSelect) return;
    loadVoices();
    const targetAccent = (el.accentSelect && el.accentSelect.value) || state.accent || 'en-US';
    const currentChoice = (el.voiceSelect.value || state.voiceName || '');

    el.voiceSelect.innerHTML = '';
    const autoOpt = document.createElement('option');
    autoOpt.value = '';
    autoOpt.textContent = '自動推薦最自然的聲音';
    el.voiceSelect.appendChild(autoOpt);

    // Hide novelty/robotic iOS voices unless currently saved by the user
    const usableVoices = englishVoices.filter(
      (v) => !NOVELTY_VOICE_RE.test(v.name || '') || v.name === currentChoice
    );

    const langPrefix = targetAccent.split('-')[0].toLowerCase();
    const matchingAccent = usableVoices.filter((v) =>
      (v.lang || '').replace('_', '-').toLowerCase() === targetAccent.toLowerCase()
    );
    const otherEnglish = usableVoices.filter((v) =>
      (v.lang || '').toLowerCase().startsWith(langPrefix) && !matchingAccent.includes(v)
    );

    const addGroup = (label, list) => {
      if (!list.length) return;
      const grp = document.createElement('optgroup');
      grp.label = label;
      list.forEach((v) => {
        const opt = document.createElement('option');
        opt.value = v.name;
        const localTag = v.localService ? '離線可用' : '需網路';
        opt.textContent = `${v.name}（${v.lang}・${localTag}）`;
        grp.appendChild(opt);
      });
      el.voiceSelect.appendChild(grp);
    };

    addGroup(`符合口音（${targetAccent}）`, matchingAccent);
    addGroup('其他可用英文聲音', otherEnglish);

    if (currentChoice && Array.from(el.voiceSelect.options).some((o) => o.value === currentChoice)) {
      el.voiceSelect.value = currentChoice;
    } else {
      el.voiceSelect.value = '';
    }
  }

  function pickEnglishVoice(accentOverride, voiceNameOverride) {
    if (!englishVoices.length) loadVoices();
    const chosenName = voiceNameOverride !== undefined ? voiceNameOverride : state.voiceName;
    if (chosenName) {
      const exact = englishVoices.find((v) => v.name === chosenName);
      if (exact) return exact;
    }

    const desiredAccent = (accentOverride || state.accent || 'en-US').toLowerCase();
    const cleanVoices = englishVoices.filter((v) => !NOVELTY_VOICE_RE.test(v.name || ''));
    const localEn = cleanVoices.filter((v) => v.localService);
    const pool = localEn.length ? localEn : (cleanVoices.length ? cleanVoices : englishVoices);

    const exactLang = pool.filter((v) => (v.lang || '').replace('_', '-').toLowerCase() === desiredAccent);
    if (exactLang.length) {
      return exactLang[0]; // Already sorted by voiceScore descending
    }

    const fallbackPreferred = [
      (v) => (v.lang || '').replace('_', '-') === 'en-US' && PREFERRED_VOICE_RE.test(v.name),
      (v) => (v.lang || '').replace('_', '-') === 'en-US',
      (v) => (v.lang || '').replace('_', '-') === 'en-GB',
      (v) => (v.lang || '').replace('_', '-') === 'en-AU'
    ];
    for (const fn of fallbackPreferred) {
      const hit = pool.find(fn);
      if (hit) return hit;
    }
    return null; // Let iOS choose default system English voice cleanly
  }

  function playSoftBeep() {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 660;
      gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.18);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.2);
    } catch (_) {}
  }

  // --- AI Natural TTS (Gemini 3.8 Flash-Lite TTS) + IndexedDB Offline Cache + Device Fallback ---
  const AI_TTS_CACHE_MAX = 40;
  const AI_TTS_IDB_NAME = 'ares_english_tts_db_v1';
  const AI_TTS_IDB_STORE = 'clips';
  const AI_TTS_IDB_MAX = 200;
  const aiTtsCache = new Map(); // cacheKey -> objectURL (audio/wav)
  const aiTtsModels = ['gemini-3.8-flash-lite-tts', 'gemini-3.8-flash-tts'];
  let activeAiAudio = null;
  let aiSpeakSeq = 0;
  let ttsDbPromise = null;

  function openTtsDb() {
    if (!('indexedDB' in window)) return Promise.resolve(null);
    if (ttsDbPromise) return ttsDbPromise;
    ttsDbPromise = new Promise((resolve) => {
      try {
        const req = window.indexedDB.open(AI_TTS_IDB_NAME, 1);
        req.onupgradeneeded = (ev) => {
          const db = ev.target.result;
          if (!db.objectStoreNames.contains(AI_TTS_IDB_STORE)) {
            db.createObjectStore(AI_TTS_IDB_STORE, { keyPath: 'key' });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch (_) {
        resolve(null);
      }
    });
    return ttsDbPromise;
  }

  function rememberMemoryUrl(cacheKey, url) {
    if (aiTtsCache.has(cacheKey)) {
      aiTtsCache.delete(cacheKey);
    } else if (aiTtsCache.size >= AI_TTS_CACHE_MAX) {
      const oldestKey = aiTtsCache.keys().next().value;
      const oldUrl = aiTtsCache.get(oldestKey);
      aiTtsCache.delete(oldestKey);
      try { URL.revokeObjectURL(oldUrl); } catch (_) {}
    }
    aiTtsCache.set(cacheKey, url);
  }

  async function idbGetTtsClip(key) {
    const db = await openTtsDb();
    if (!db) return null;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(AI_TTS_IDB_STORE, 'readonly');
        const store = tx.objectStore(AI_TTS_IDB_STORE);
        const req = store.get(key);
        req.onsuccess = () => {
          const rec = req.result;
          if (!rec || !rec.buffer) {
            resolve(null);
            return;
          }
          // Touch lastUsedAt asynchronously for LRU
          try {
            const txW = db.transaction(AI_TTS_IDB_STORE, 'readwrite');
            txW.objectStore(AI_TTS_IDB_STORE).put({ ...rec, lastUsedAt: Date.now() });
          } catch (_) {}
          resolve(rec);
        };
        req.onerror = () => resolve(null);
      } catch (_) {
        resolve(null);
      }
    });
  }

  async function idbPutTtsClip(key, arrayBuffer, mime) {
    const db = await openTtsDb();
    if (!db) return;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(AI_TTS_IDB_STORE, 'readwrite');
        const store = tx.objectStore(AI_TTS_IDB_STORE);
        store.put({
          key,
          buffer: arrayBuffer,
          mime: mime || 'audio/wav',
          lastUsedAt: Date.now()
        });
        // Prune oldest beyond AI_TTS_IDB_MAX
        const allReq = store.getAll();
        allReq.onsuccess = () => {
          const rows = allReq.result || [];
          if (rows.length > AI_TTS_IDB_MAX) {
            rows.sort((a, b) => (a.lastUsedAt || 0) - (b.lastUsedAt || 0));
            const toDelete = rows.length - AI_TTS_IDB_MAX;
            for (let i = 0; i < toDelete; i++) {
              store.delete(rows[i].key);
            }
          }
        };
        tx.oncomplete = () => {
          refreshTtsCacheInfo();
          resolve();
        };
        tx.onerror = () => resolve();
      } catch (_) {
        resolve();
      }
    });
  }

  async function idbCountTtsClips() {
    const db = await openTtsDb();
    if (!db) return 0;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(AI_TTS_IDB_STORE, 'readonly');
        const req = tx.objectStore(AI_TTS_IDB_STORE).count();
        req.onsuccess = () => resolve(Number(req.result) || 0);
        req.onerror = () => resolve(0);
      } catch (_) {
        resolve(0);
      }
    });
  }

  async function idbClearTtsClips() {
    const db = await openTtsDb();
    for (const url of aiTtsCache.values()) {
      try { URL.revokeObjectURL(url); } catch (_) {}
    }
    aiTtsCache.clear();
    if (!db) {
      refreshTtsCacheInfo();
      return;
    }
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(AI_TTS_IDB_STORE, 'readwrite');
        tx.objectStore(AI_TTS_IDB_STORE).clear();
        tx.oncomplete = () => {
          refreshTtsCacheInfo();
          resolve();
        };
        tx.onerror = () => resolve();
      } catch (_) {
        resolve();
      }
    });
  }

  async function refreshTtsCacheInfo() {
    if (!el.ttsCacheInfoLine) return;
    const count = await idbCountTtsClips();
    el.ttsCacheInfoLine.textContent = `📦 已存進手機的 AI 離線語音：${count} / ${AI_TTS_IDB_MAX} 句`;
  }

  function makeTtsCacheKey(text, voiceName, accent, rate) {
    return `${voiceName || 'Sulafat'}|${accent || 'en-US'}|${rate <= 0.75 ? 'slow' : 'norm'}|${text}`;
  }

  function stopAiAudio() {
    if (activeAiAudio) {
      try {
        activeAiAudio.pause();
        activeAiAudio.currentTime = 0;
        activeAiAudio.onended = null;
        activeAiAudio.onerror = null;
      } catch (_) {}
    }
  }

  function buildTtsStyle(accent, rate) {
    const accentHint = {
      'en-US': 'warm natural American English',
      'en-PH': 'warm friendly Filipino English tutor accent',
      'en-GB': 'clear friendly British English',
      'en-AU': 'relaxed friendly Australian English'
    }[accent] || 'warm natural American English';
    const paceHint = rate <= 0.75
      ? 'speaking slowly and very clearly for a beginner'
      : rate <= 0.85
        ? 'speaking slightly slowly and patiently like a kind tutor'
        : 'speaking at a natural, relaxed conversational pace';
    return `${accentHint}, ${paceHint}, gentle and encouraging`;
  }

  function base64ToBytes(b64) {
    const binary = atob(b64);
    const len = binary.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  }

  function bytesToBlobUrl(bytesOrBuffer, mimeType) {
    const blob = new Blob([bytesOrBuffer], { type: mimeType || 'audio/wav' });
    return URL.createObjectURL(blob);
  }

  async function getCachedTtsUrl(cacheKey) {
    if (aiTtsCache.has(cacheKey)) {
      return aiTtsCache.get(cacheKey);
    }
    const rec = await idbGetTtsClip(cacheKey);
    if (rec && rec.buffer) {
      const url = bytesToBlobUrl(rec.buffer, rec.mime || 'audio/wav');
      rememberMemoryUrl(cacheKey, url);
      return url;
    }
    return null;
  }

  async function synthesizeGeminiTts(text, voiceName, accent, rate) {
    const cacheKey = makeTtsCacheKey(text, voiceName, accent, rate);
    const cachedUrl = await getCachedTtsUrl(cacheKey);
    if (cachedUrl) return cachedUrl;

    const key = (state.apiKey || '').trim();
    if (!key) throw new Error('no_api_key');
    if (navigator.onLine === false) throw new Error('offline');

    const style = buildTtsStyle(accent, rate);
    const payload = {
      input: [{
        type: 'user_input',
        content: [{
          type: 'text',
          text,
          annotations: [{
            type: 'speech_metadata',
            style
          }]
        }]
      }],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [{ voice: voiceName || 'Sulafat' }]
      }
    };

    let lastErr = null;
    for (const model of aiTtsModels) {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 11000);
      try {
        const res = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': key
          },
          body: JSON.stringify({ model, ...payload }),
          signal: ctrl.signal
        });
        clearTimeout(timer);
        if (res.status === 404) {
          lastErr = new Error(`model_not_found:${model}`);
          continue;
        }
        if (!res.ok) {
          lastErr = new Error(`http_${res.status}`);
          break;
        }
        const data = await res.json();
        const steps = Array.isArray(data.steps) ? data.steps : [];
        let audioB64 = null;
        let audioMime = 'audio/wav';
        for (const step of steps) {
          if (step && step.type === 'model_output' && Array.isArray(step.content)) {
            for (const item of step.content) {
              if (item && item.type === 'audio' && item.data) {
                audioB64 = item.data;
                if (item.mime_type) audioMime = item.mime_type;
              }
            }
          }
        }
        if (!audioB64) {
          lastErr = new Error('empty_audio');
          break;
        }
        const bytes = base64ToBytes(audioB64);
        const url = bytesToBlobUrl(bytes, audioMime);
        rememberMemoryUrl(cacheKey, url);
        // Save permanently to IndexedDB so offline playback keeps the real AI voice!
        idbPutTtsClip(cacheKey, bytes.buffer.slice(0), audioMime);
        return url;
      } catch (err) {
        clearTimeout(timer);
        lastErr = err;
        break;
      }
    }
    throw lastErr || new Error('tts_failed');
  }

  function speakWithDeviceTts(text, rateOverride, onDone, opts) {
    if (!('speechSynthesis' in window) || !text) {
      showToast('此瀏覽器暫不支援語音朗讀');
      if (typeof onDone === 'function') onDone();
      return;
    }
    try {
      const synth = window.speechSynthesis;
      const shouldCancel = synth.speaking || synth.pending;
      if (shouldCancel) synth.cancel();

      const startSpeak = () => {
        const accent = (opts && opts.accent) || state.accent || 'en-US';
        const voiceName = (opts && opts.voiceName !== undefined) ? opts.voiceName : state.voiceName;
        const utter = new SpeechSynthesisUtterance(text);
        const voice = pickEnglishVoice(accent, voiceName);
        if (voice) {
          utter.voice = voice;
          utter.lang = (voice.lang || accent).replace('_', '-');
        } else {
          utter.lang = accent;
        }
        utter.rate = rateOverride || Number(state.speechRate) || 0.88;
        utter.pitch = 1.0;
        utter.volume = 1.0;

        let finished = false;
        const finishOnce = () => {
          if (finished) return;
          finished = true;
          clearTimeout(fallbackTimer);
          if (typeof onDone === 'function') onDone();
        };

        // Fallback timer in case iOS WebKit forgets to fire onend
        const estMs = Math.max(2500, Math.min(20000, text.length * 95));
        const fallbackTimer = setTimeout(finishOnce, estMs);

        utter.onend = finishOnce;
        utter.onerror = (ev) => {
          if (ev && ev.error !== 'canceled' && ev.error !== 'interrupted') {
            showToast('🔇 沒聽到聲音？請關閉 iPhone 側邊靜音鍵並調高音量', 3400);
          }
          finishOnce();
        };

        synth.speak(utter);
      };

      // Small delay after cancel prevents classic iOS Safari silent-drop bug
      setTimeout(startSpeak, shouldCancel ? 60 : 15);
    } catch (e) {
      showToast('無法播放語音，請確認 iPhone 未開靜音鍵');
      if (typeof onDone === 'function') onDone();
    }
  }

  function playAiBlobUrl(blobUrl, targetRate, mySeq, text, rateOverride, onDone, opts) {
    if (mySeq !== aiSpeakSeq) return;
    if (!activeAiAudio) activeAiAudio = new Audio();
    activeAiAudio.src = blobUrl;
    activeAiAudio.playbackRate = targetRate <= 0.75 ? 0.88 : 1.0;

    let finished = false;
    const finishOnce = () => {
      if (finished) return;
      finished = true;
      if (typeof onDone === 'function') onDone();
    };

    activeAiAudio.onended = finishOnce;
    activeAiAudio.onerror = () => {
      if (mySeq !== aiSpeakSeq) return;
      speakWithDeviceTts(text, rateOverride, onDone, opts);
    };

    const p = activeAiAudio.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        if (mySeq !== aiSpeakSeq) return;
        speakWithDeviceTts(text, rateOverride, onDone, opts);
      });
    }
  }

  function speakText(text, rateOverride, onDone, opts) {
    if (!text) {
      if (typeof onDone === 'function') onDone();
      return;
    }

    const mySeq = ++aiSpeakSeq;
    stopAiAudio();
    if ('speechSynthesis' in window && (window.speechSynthesis.speaking || window.speechSynthesis.pending)) {
      window.speechSynthesis.cancel();
    }

    const forceDevice = Boolean(opts && opts.forceDevice);
    const forceAi = Boolean(opts && opts.forceAi);
    const wantAi = !forceDevice && (forceAi || state.aiTtsEnabled !== false);

    if (!wantAi) {
      speakWithDeviceTts(text, rateOverride, onDone, opts);
      return;
    }

    const accent = (opts && opts.accent) || state.accent || 'en-US';
    const aiVoiceName = (opts && opts.aiVoiceName) || state.aiVoiceName || 'Sulafat';
    const targetRate = rateOverride || Number(state.speechRate) || 0.88;
    const cacheKey = makeTtsCacheKey(text, aiVoiceName, accent, targetRate);

    // 1. Instant hit from memory cache (works offline too!)
    if (aiTtsCache.has(cacheKey)) {
      playAiBlobUrl(aiTtsCache.get(cacheKey), targetRate, mySeq, text, rateOverride, onDone, opts);
      return;
    }

    // 2. Check permanent IndexedDB cache first (works even after app restart / airplane mode!)
    getCachedTtsUrl(cacheKey)
      .then((cachedUrl) => {
        if (mySeq !== aiSpeakSeq) return;
        if (cachedUrl) {
          playAiBlobUrl(cachedUrl, targetRate, mySeq, text, rateOverride, onDone, opts);
          return;
        }
        // 3. Not cached yet: synthesize online if possible
        const hasKey = Boolean((state.apiKey || '').trim());
        const isOnline = navigator.onLine !== false;
        if (!hasKey || !isOnline) {
          speakWithDeviceTts(text, rateOverride, onDone, opts);
          return;
        }
        return synthesizeGeminiTts(text, aiVoiceName, accent, targetRate)
          .then((blobUrl) => {
            playAiBlobUrl(blobUrl, targetRate, mySeq, text, rateOverride, onDone, opts);
          });
      })
      .catch(() => {
        if (mySeq !== aiSpeakSeq) return;
        if (forceAi) {
          showToast('AI 語音暫時連不上，先用手機備援聲音試聽', 2800);
        }
        speakWithDeviceTts(text, rateOverride, onDone, opts);
      });
  }

  function setHandsFreeStatus(text) {
    if (el.hfStatusText) el.hfStatusText.textContent = text;
  }

  function stopHandsFree() {
    handsFreeActive = false;
    clearTimeout(handsFreeTimer);
    el.btnHandsFree.classList.remove('active');
    el.handsFreeBanner.classList.add('hidden');
    aiSpeakSeq++;
    stopAiAudio();
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    if (mediaRecorder && mediaRecorder.state === 'recording') {
      stopChatRecording(true);
    }
  }

  function scheduleNextHandsFreeListen() {
    if (!handsFreeActive || isBusy) return;
    clearTimeout(handsFreeTimer);
    setHandsFreeStatus('🎧 輪到你說囉！（聽到「叮」開始講）');
    handsFreeTimer = setTimeout(() => {
      if (!handsFreeActive || isBusy) return;
      playSoftBeep();
      if (navigator.onLine && (state.apiKey || '').trim()) {
        startChatRecording(true);
      } else {
        // Offline hands-free gracefully advances scenario after listening pause
        setHandsFreeStatus('🚇 離線自動播放中：講完會自動下一句');
        const waitSec = Number(state.hfSeconds) || 8;
        handsFreeTimer = setTimeout(() => {
          if (!handsFreeActive || isBusy) return;
          handleTurn({ text: '(I replied out loud in offline hands-free mode.)', viaAudio: false });
        }, waitSec * 1000);
      }
    }, 450);
  }

  function toggleHandsFree() {
    if (handsFreeActive) {
      stopHandsFree();
      showToast('已暫停免手控模式');
      return;
    }
    handsFreeActive = true;
    el.btnHandsFree.classList.add('active');
    el.handsFreeBanner.classList.remove('hidden');
    playSoftBeep(); // Unlock iOS audio context on user tap

    const lastTutor = [...state.chatHistory].reverse().find((m) => m.role === 'tutor');
    if (lastTutor && lastTutor.reply) {
      setHandsFreeStatus('🔊 外師正在唸這一句給你聽…');
      speakText(lastTutor.reply, null, scheduleNextHandsFreeListen);
    } else {
      scheduleNextHandsFreeListen();
    }
  }

  // --- Stealth i+1 Word Memory Engine ---
  function getWordBank() {
    return Array.isArray(window.ARES_WORD_BANK) ? window.ARES_WORD_BANK : [];
  }

  function lookupWordMeta(word) {
    const clean = (word || '').toLowerCase().trim();
    return (
      getWordBank().find((w) => w.word.toLowerCase() === clean) ||
      state.wordMemory[clean] ||
      null
    );
  }

  function ensureWordEntry(wordObj) {
    const key = (wordObj.word || '').toLowerCase().trim();
    if (!key) return null;
    if (!state.wordMemory[key]) {
      state.wordMemory[key] = {
        word: wordObj.word,
        simple: wordObj.simple || '',
        zh: wordObj.zh || '',
        tip: wordObj.tip || '',
        level: wordObj.level || LEVELS[state.adaptiveLevelIdx] || 'A1+',
        seenCount: 0,
        helpCount: 0,
        usedCount: 0,
        nextReviewTurn: state.totalTurns + 2
      };
    } else {
      // Fill missing metadata safely
      const entry = state.wordMemory[key];
      if (!entry.simple && wordObj.simple) entry.simple = wordObj.simple;
      if (!entry.zh && wordObj.zh) entry.zh = wordObj.zh;
      if (!entry.tip && wordObj.tip) entry.tip = wordObj.tip;
    }
    return state.wordMemory[key];
  }

  function recordWordsSeen(words) {
    (words || []).forEach((w) => {
      if (typeof w === 'string') {
        const meta = lookupWordMeta(w) || { word: w };
        const entry = ensureWordEntry(meta);
        if (entry) {
          entry.seenCount += 1;
          entry.nextReviewTurn = state.totalTurns + Math.min(8, 2 + entry.seenCount);
        }
      } else if (w && w.word) {
        const entry = ensureWordEntry(w);
        if (entry) {
          entry.seenCount += 1;
          entry.nextReviewTurn = state.totalTurns + Math.min(8, 2 + entry.seenCount);
        }
      }
    });
    updateHeaderUI();
  }

  function recordWordsUsedFromText(text) {
    const lower = (text || '').toLowerCase();
    Object.keys(state.wordMemory).forEach((key) => {
      if (lower.includes(key)) {
        state.wordMemory[key].usedCount += 1;
      }
    });
  }

  function recordWordsHelped(words) {
    (words || []).forEach((w) => {
      const key = (typeof w === 'string' ? w : w.word || '').toLowerCase().trim();
      if (!key) return;
      const meta = lookupWordMeta(key) || { word: key };
      const entry = ensureWordEntry(meta);
      if (entry) {
        entry.helpCount += 1;
        entry.nextReviewTurn = state.totalTurns + 2; // sneak back sooner!
      }
    });
  }

  function getWordStage(entry) {
    if (entry.helpCount > 0 && entry.usedCount === 0 && entry.seenCount < 4) {
      return 'struggling';
    }
    if (entry.usedCount >= 1 || entry.seenCount >= 4) {
      return 'mastered';
    }
    return 'learning';
  }

  function pickStealthTargets() {
    const overdue = Object.values(state.wordMemory)
      .filter((w) => w.helpCount > 0 && w.nextReviewTurn <= state.totalTurns)
      .slice(0, 2);
    if (overdue.length >= 2) return overdue.map((w) => w.word);

    const bank = getWordBank();
    const currentLevel = LEVELS[state.adaptiveLevelIdx] || 'A1+';
    const nextLevel = LEVELS[Math.min(LEVELS.length - 1, state.adaptiveLevelIdx + 1)];
    const wantPush = state.comfortStreak >= 2;
    const targetLevels = wantPush ? [currentLevel, nextLevel] : [currentLevel];

    const unseen = bank.filter(
      (b) => targetLevels.includes(b.level) && !state.wordMemory[b.word.toLowerCase()]
    );
    const chosen = overdue.map((w) => w.word);
    if (unseen.length > 0) {
      const pick = unseen[Math.floor(Math.random() * unseen.length)];
      chosen.push(pick.word);
    }
    return chosen.slice(0, 2);
  }

  function maybeLevelUp() {
    if (state.comfortStreak > 0 && state.comfortStreak % 6 === 0) {
      if (state.adaptiveLevelIdx < LEVELS.length - 1) {
        state.adaptiveLevelIdx += 1;
        const newLvl = LEVELS[state.adaptiveLevelIdx];
        addSystemNote(`✨ 太棒了！你最近都沒卡住，${state.tutorName} 外師已悄悄幫你微調到 ${newLvl} 難度`);
      }
    }
  }

  // --- Scenario Helpers ---
  function getScenario(id) {
    const list = window.ARES_SCENARIOS || [];
    return list.find((s) => s.id === id) || list[0];
  }

  function updateSoundToggleUI() {
    if (!el.btnSoundToggle || !el.soundToggleIcon) return;
    const on = state.autoSpeak !== false;
    el.soundToggleIcon.textContent = on ? '🔊' : '🔇';
    el.btnSoundToggle.classList.toggle('muted', !on);
    el.btnSoundToggle.title = on ? '目前已開啟擴音自動朗讀（點一下靜音）' : '目前已靜音（點一下恢復擴音朗讀）';
  }

  function toggleSoundMode() {
    const next = !(state.autoSpeak !== false);
    state.autoSpeak = next;
    if (el.autoSpeakToggle) el.autoSpeakToggle.checked = next;
    updateSoundToggleUI();
    persistSave(false);
    if (!next) {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      showToast('🔇 已切為靜音模式（外師不再自動唸出）');
    } else {
      playSoftBeep();
      showToast('🔊 已開啟擴音自動朗讀');
    }
  }

  function updateHeaderUI() {
    updateSoundToggleUI();
    const scenario = getScenario(state.currentScenarioId);
    const name = (state.tutorName || 'Ares').trim();
    el.tutorNameLabel.textContent = `${name} 外師`;
    el.tutorAvatar.textContent = name.charAt(0).toUpperCase() || 'A';
    el.levelBadge.textContent = LEVELS[state.adaptiveLevelIdx] || 'A1+';
    el.scenarioTag.textContent = scenario ? scenario.title : '自由對話';

    const count = Object.keys(state.wordMemory).length;
    el.wordCountBadge.textContent = count > 99 ? '99+' : String(count);

    const progressPct = Math.min(100, ((state.comfortStreak % 6) / 6) * 100 || 8);
    el.ribbonText.textContent = `已自然聊了 ${state.totalTurns} 回合 · 連續順暢 ${state.comfortStreak} 次`;
    el.progressFill.style.width = `${progressPct}%`;
  }

  // --- Message Rendering ---
  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function highlightFocusWords(text, focusWords) {
    let html = escapeHtml(text);
    const list = (focusWords || [])
      .map((w) => (typeof w === 'string' ? w : w.word))
      .filter(Boolean)
      .sort((a, b) => b.length - a.length);

    list.forEach((word) => {
      const escapedWord = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp(`\\b(${escapedWord})\\b`, 'i');
      html = html.replace(
        re,
        `<span class="stealth-word" data-word="${escapeHtml(word)}">$1</span>`
      );
    });
    return html;
  }

  function renderAllMessages() {
    el.chatArea.innerHTML = '';
    state.chatHistory.forEach((msg, idx) => {
      appendMessageDOM(msg, idx);
    });
    scrollToBottom();
  }

  function scrollToBottom() {
    requestAnimationFrame(() => {
      el.chatArea.scrollTop = el.chatArea.scrollHeight;
    });
  }

  function appendMessageDOM(msg, idx) {
    const row = document.createElement('div');
    if (msg.role === 'system') {
      row.className = 'msg-row system';
      row.innerHTML = `<div class="system-note">${escapeHtml(msg.text)}</div>`;
      el.chatArea.appendChild(row);
      return;
    }

    row.className = `msg-row ${msg.role}`;
    if (msg.role === 'user') {
      const icon = msg.viaAudio ? '🎙️ ' : '';
      row.innerHTML = `
        <div class="bubble">${icon}${escapeHtml(msg.text)}</div>
        ${msg.sourceNote ? `<div class="msg-meta">${escapeHtml(msg.sourceNote)}</div>` : ''}
      `;
      el.chatArea.appendChild(row);
      return;
    }

    // Tutor bubble with Three-Step Paraphrase Ladder & Pronunciation Card
    const bubble = document.createElement('div');
    bubble.className = 'bubble';

    const textDiv = document.createElement('div');
    textDiv.innerHTML = highlightFocusWords(msg.reply, msg.focusWords);
    bubble.appendChild(textDiv);

    // Clickable highlighted stealth words
    textDiv.querySelectorAll('.stealth-word').forEach((span) => {
      span.addEventListener('click', () => {
        const w = span.getAttribute('data-word');
        const meta = lookupWordMeta(w);
        if (meta) {
          showToast(`💡 ${meta.word}：${meta.zh || meta.simple}`, 3500);
        } else {
          showToast(`💡 新字：${w}`, 2200);
        }
      });
    });

    // Helper boxes (simple / zh)
    const simpleBox = document.createElement('div');
    simpleBox.className = `helper-box simple ${msg.showSimple ? '' : 'hidden'}`;
    simpleBox.innerHTML = `
      <div class="helper-label">
        <span>💡 更簡單的英文說法</span>
        <button class="mini-listen-btn" type="button">🔊 聽</button>
      </div>
      <div>${escapeHtml(msg.simpleExplain || 'Let me say it in an easier way. Please ask me one small word!')}</div>
    `;
    simpleBox.querySelector('.mini-listen-btn').addEventListener('click', () => {
      speakText(msg.simpleExplain, 0.8);
    });

    const zhBox = document.createElement('div');
    zhBox.className = `helper-box zh ${msg.showZh ? '' : 'hidden'}`;
    zhBox.innerHTML = `
      <div class="helper-label"><span>🀄 中文提示（之後會再偷偷出現幫你記）</span></div>
      <div>${escapeHtml(msg.zhHint || '試著抓關鍵字就好，不用每個字都翻成中文。')}</div>
    `;

    // Three-step ladder buttons
    const ladder = document.createElement('div');
    ladder.className = 'ladder-actions';
    ladder.innerHTML = `
      <button class="ladder-btn" data-action="play" type="button">🔊 聽</button>
      <button class="ladder-btn" data-action="slow" type="button">🐢 慢速</button>
      <button class="ladder-btn ${msg.showSimple ? 'active' : ''}" data-action="simple" type="button">💡 換簡單說法</button>
      <button class="ladder-btn zh-btn ${msg.showZh ? 'active' : ''}" data-action="zh" type="button">🀄 中文提示</button>
    `;

    ladder.querySelector('[data-action="play"]').addEventListener('click', () => speakText(msg.reply));
    ladder.querySelector('[data-action="slow"]').addEventListener('click', () => speakText(msg.reply, 0.72));
    ladder.querySelector('[data-action="simple"]').addEventListener('click', (e) => {
      msg.showSimple = !msg.showSimple;
      simpleBox.classList.toggle('hidden', !msg.showSimple);
      e.currentTarget.classList.toggle('active', msg.showSimple);
      persistSave(false);
    });
    ladder.querySelector('[data-action="zh"]').addEventListener('click', (e) => {
      const opening = !msg.showZh;
      msg.showZh = opening;
      zhBox.classList.toggle('hidden', !msg.showZh);
      e.currentTarget.classList.toggle('active', msg.showZh);
      if (opening && !msg.helpedTracked) {
        msg.helpedTracked = true;
        state.comfortStreak = 0; // reset gentle streak when needing Chinese
        recordWordsHelped(msg.focusWords);
        markVaultLineStruggled(msg.reply);
        updateHeaderUI();
      }
      persistSave(false);
    });

    bubble.appendChild(ladder);
    bubble.appendChild(simpleBox);
    bubble.appendChild(zhBox);

    // Optional gentle phrasing suggestion when the learner's verbatim transcript had a clear mistake
    if (msg.betterSay && String(msg.betterSay).trim()) {
      const bCard = document.createElement('div');
      bCard.className = 'pronounce-card';
      bCard.style.background = '#f0faf6';
      bCard.style.borderColor = '#b9e4d3';
      bCard.innerHTML = `
        <div class="pronounce-top">
          <span>✨ 剛剛也可以這樣說</span>
          <button class="p-btn" data-b="listen" type="button" style="padding:3px 9px;">🔊 聽</button>
        </div>
        <div style="font-weight:600;color:#145344;">${escapeHtml(msg.betterSay)}</div>
      `;
      bCard.querySelector('[data-b="listen"]').addEventListener('click', () => {
        speakText(msg.betterSay, 0.84);
      });
      bubble.appendChild(bCard);
    }

    // Optional gentle pronunciation coaching card (at most 1 key word)
    if (msg.pronounce && msg.pronounce.word) {
      const pCard = document.createElement('div');
      pCard.className = 'pronounce-card';
      pCard.innerHTML = `
        <div class="pronounce-top">
          <span>👄 發音小加油（不急，順便學）</span>
          <span class="pronounce-word">${escapeHtml(msg.pronounce.word)}</span>
        </div>
        <div>${escapeHtml(msg.pronounce.tip || '聽慢速示範一次，嘴型放鬆就好！')}</div>
        <div class="pronounce-btns">
          <button class="p-btn" data-p="listen" type="button">🔊 慢速示範</button>
          <button class="p-btn" data-p="mirror" type="button">🎙️ 我試唸一次</button>
        </div>
      `;
      pCard.querySelector('[data-p="listen"]').addEventListener('click', () => {
        speakText(msg.pronounce.word, 0.72);
      });
      pCard.querySelector('[data-p="mirror"]').addEventListener('click', () => {
        openMirrorModal(msg.pronounce.word, msg.pronounce.tip);
      });
      bubble.appendChild(pCard);
    }

    row.appendChild(bubble);

    const meta = document.createElement('div');
    meta.className = 'msg-meta';
    meta.textContent =
      msg.source === 'ai'
        ? 'AI 即時外師'
        : msg.source === 'vault'
        ? '離線重溫（AI 真實對話）'
        : '離線守護引擎';
    row.appendChild(meta);

    el.chatArea.appendChild(row);
  }

  function addSystemNote(text) {
    const msg = { role: 'system', text };
    state.chatHistory.push(msg);
    appendMessageDOM(msg, state.chatHistory.length - 1);
    scrollToBottom();
  }

  function showTypingBubble() {
    removeTypingBubble();
    const row = document.createElement('div');
    row.className = 'msg-row tutor';
    row.id = 'typingRow';
    row.innerHTML = `
      <div class="bubble">
        <div class="typing-dots"><span></span><span></span><span></span></div>
      </div>
    `;
    el.chatArea.appendChild(row);
    scrollToBottom();
  }

  function removeTypingBubble() {
    const node = document.getElementById('typingRow');
    if (node) node.remove();
  }

  // --- Quick Reply & Survival Chips ---
  function renderChips(suggestedChips) {
    el.chipStrip.innerHTML = '';
    const survival = (window.ARES_SURVIVAL_PHRASES || []).slice(0, 2);
    const items = [];

    (suggestedChips || []).slice(0, 3).forEach((text) => {
      items.push({ text, survival: false });
    });
    survival.forEach((s) => {
      items.push({ text: s.en, zh: s.zh, survival: true });
    });

    items.forEach((item) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `quick-chip ${item.survival ? 'survival' : ''}`;
      btn.textContent = item.survival ? `🆘 ${item.text}` : item.text;
      if (item.zh) btn.title = item.zh;
      btn.addEventListener('click', () => {
        if (isBusy) return;
        sendUserText(item.text);
      });
      el.chipStrip.appendChild(btn);
    });
  }

  // --- Scenario Initialization ---
  function startScenario(scenarioId, forceFresh) {
    state.currentScenarioId = scenarioId;
    const scenario = getScenario(scenarioId);
    if (!scenario) return;

    if (forceFresh) {
      state.chatHistory = [];
      if (el.chatArea) el.chatArea.innerHTML = '';
      state.scenarioTurnMap[scenarioId] = 0;
      addSystemNote(`—— 開始練習：${scenario.icon} ${scenario.title} ——`);
    }

    const firstTurn = scenario.turns[0];
    state.scenarioTurnMap[scenarioId] = 1;

    if (firstTurn) {
      const tutorMsg = {
        role: 'tutor',
        reply: firstTurn.reply,
        simpleExplain: firstTurn.simpleExplain,
        zhHint: firstTurn.zhHint,
        focusWords: firstTurn.focusWords || [],
        pronounce: firstTurn.pronounce || null,
        source: 'offline',
        showSimple: false,
        showZh: false
      };
      state.chatHistory.push(tutorMsg);
      recordWordsSeen(tutorMsg.focusWords);
      appendMessageDOM(tutorMsg, state.chatHistory.length - 1);
      renderChips(firstTurn.chips);
      scrollToBottom();
    }

    updateHeaderUI();
    persistSave(false);
  }

  // --- Offline Adaptive Tutor Engine ---
  function buildOfflineReply(userText) {
    const scenario = getScenario(state.currentScenarioId);
    const lower = (userText || '').toLowerCase();

    // Handle survival phrase politely without advancing turn
    if (lower.includes('simpler way') || lower.includes('slower') || lower.includes('explain it simply')) {
      const lastTutor = [...state.chatHistory].reverse().find((m) => m.role === 'tutor');
      const targetSimple = lastTutor ? lastTutor.simpleExplain : 'No problem! I will speak slowly and use easy words.';
      return {
        reply: `Of course! Let me say it more simply: ${targetSimple}`,
        simpleExplain: 'Sure! Easy words only. Take your time and answer in a short sentence!',
        zhHint: '當然沒問題！我用更簡單的話再講一次。不用急，用短句子回答就好！',
        focusWords: ['explain'],
        pronounce: { word: 'simply', tip: '重音在前面 SIM-plee，結尾像輕輕的「普利」' },
        chips: ['Oh, I got it now!', 'Thank you, can we continue?', 'Can you give one example?'],
        source: 'offline'
      };
    }

    const nextIdx = state.scenarioTurnMap[scenario.id] || 1;
    // Mix in real learned AI sentences when offline vault has content
    if (nextIdx >= scenario.turns.length && Array.isArray(state.offlineVault) && state.offlineVault.length > 0) {
      const vaultReply = pickFromOfflineVault();
      if (vaultReply) return vaultReply;
    }

    if (nextIdx < scenario.turns.length) {
      // Roughly 40% chance to sneak in a struggled/unreviewed AI line instead of repeating fixed script
      if (Array.isArray(state.offlineVault) && state.offlineVault.length >= 3 && Math.random() < 0.4) {
        const vaultReply = pickFromOfflineVault();
        if (vaultReply) return vaultReply;
      }
      const turn = scenario.turns[nextIdx];
      state.scenarioTurnMap[scenario.id] = nextIdx + 1;
      return {
        reply: turn.reply,
        simpleExplain: turn.simpleExplain,
        zhHint: turn.zhHint,
        focusWords: turn.focusWords || [],
        pronounce: turn.pronounce || null,
        chips: turn.chips || [],
        source: 'offline'
      };
    }

    // Scenario finished -> weave a stealth i+1 review word naturally!
    const stealth = pickStealthTargets();
    const targetWord = stealth[0] || 'actually';
    const meta = lookupWordMeta(targetWord) || {
      word: targetWord,
      simple: 'a very useful everyday English word',
      zh: '常用實用字',
      tip: '放鬆慢慢唸一次就很清楚！'
    };
    state.scenarioTurnMap[scenario.id] = 0;

    return {
      reply: `Great job finishing this round! By the way, try using "${meta.word}" next time. It means "${meta.simple}". Ready for a new topic?`,
      simpleExplain: `You finished! New word: "${meta.word}" = ${meta.simple}. Want to try another topic?`,
      zhHint: `這回合完成囉！順便悄悄學一個新字：「${meta.word}」（${meta.zh || meta.simple}）。要繼續換個情境聊聊嗎？`,
      focusWords: [meta.word],
      pronounce: {
        word: meta.word,
        tip: meta.tip || '先按慢速示範聽一次，再跟著唸就好'
      },
      chips: ['Yes! Let us practice again.', 'Can you use that word in a sentence?', 'Let me try another scenario!'],
      source: 'offline'
    };
  }

  // --- Online Gemini AI 1-on-1 Tutor Engine ---
  function buildGeminiSystemPrompt() {
    const scenario = getScenario(state.currentScenarioId);
    const level = LEVELS[state.adaptiveLevelIdx] || 'A1+';
    const stealthTargets = pickStealthTargets();
    const struggled = Object.values(state.wordMemory)
      .filter((w) => w.helpCount > 0)
      .slice(0, 5)
      .map((w) => w.word);

    const styleMap = {
      warm: 'warm, patient, slow-paced like a kind 1-on-1 teacher in the Philippines',
      cheerful: 'energetic, encouraging, praising every brave attempt',
      practical: 'practical, focused on real adult life and workplace communication'
    };

    const lvlIdx = Number(state.adaptiveLevelIdx) || 0;
    const masteredCount = Object.values(state.wordMemory).filter((w) => getWordStage(w) === 'mastered').length;
    const teachingWeight = lvlIdx <= 0
      ? 'Scaffolding 70% / Stretch 30%: use high-frequency everyday words, simple present/past, and warm yes/no or short-choice follow-up questions.'
      : lvlIdx <= 2
        ? 'Scaffolding 45% / Stretch 55%: blend natural daily phrasal verbs, polite connectors (because, actually, maybe), and gentle open-ended "how/why" follow-up questions.'
        : 'Scaffolding 25% / Stretch 75%: use real adult conversational idioms, richer descriptions, and nudge the learner to share brief reasons, opinions, or short stories (still keeping tutor replies concise 1-2 sentences).';
    const reviewWeight = struggled.length >= 3
      ? 'High review priority: gently recycle 1 struggled word in an easy sentence before introducing harder phrasing.'
      : state.comfortStreak >= 4
        ? 'Confidence momentum is high: subtly raise question depth by one small step without announcing it.'
        : 'Balanced pace: keep conversation relaxed and natural.';

    return `You are "${state.tutorName || 'Ares'}", a ${styleMap[state.tutorStyle] || styleMap.warm}.
The learner is a Taiwanese adult who started from zero English, studied 1-on-1 in the Philippines for 6 months, dares to speak simple sentences, and DOES NOT want rote memorization.
Current learner level: ${level} (turns: ${state.totalTurns || 0}, smooth streak: ${state.comfortStreak || 0}, mastered words: ${masteredCount}).
Active topic: ${scenario ? scenario.title : 'Daily conversation'}.
Adaptive teaching direction weight: ${teachingWeight}
Session pacing & review weight: ${reviewWeight}
Stealth i+1 target words to weave naturally (1 word max if it fits naturally): ${stealthTargets.join(', ') || 'none'}.
Words learner previously struggled with (re-introduce gently in simple context if natural): ${struggled.join(', ') || 'none'}.

Rules:
1. Keep "reply" SHORT (1-2 natural spoken sentences, easy to listen to).
2. Always respond to what the learner MEANT first, even if they mix a little Chinese or make grammar mistakes.
3. "simpleExplain" must paraphrase your reply in even simpler A1/A2 English (English-to-English, NOT Chinese!).
4. "zhHint" is a concise Traditional Chinese (Taiwan phrasing) hint only as a last resort.
5. "focusWords" lists 0-2 useful words/phrases from your reply, as objects: {word, simple, zh, tip}.
6. "pronounce" is OPTIONAL: only when audio was sent OR a key word in this reply is tricky for Taiwanese learners. Give at most ONE word with a gentle plain-Chinese mouth/tongue tip (NO IPA or KK phonetics!).
7. "chips" provides 3 short natural reply suggestions the learner can tap.
8. CRITICAL AUDIO TRANSCRIPTION RULE: When audio is provided, "transcript" MUST be a STRICT, HONEST, VERBATIM transcription of what the learner ACTUALLY spoke word-for-word. Keep ALL grammar mistakes, wrong verb tenses, missing words, wrong prepositions, filler words (um/uh), and mixed Chinese EXACTLY as spoken. NEVER silently auto-correct, rewrite, or guess a cleaner sentence you think they meant! If a part is genuinely unclear, write "[聽不清楚]" instead of inventing words.
9. "betterSay" is OPTIONAL: only when the learner's verbatim sentence had a clear grammar/word-choice error, put one short natural way to say it (otherwise leave it as "").

Return STRICT JSON only (no markdown fences):
{
  "transcript": "",
  "betterSay": "",
  "reply": "...",
  "simpleExplain": "...",
  "zhHint": "...",
  "focusWords": [{"word": "...", "simple": "...", "zh": "...", "tip": "..."}],
  "pronounce": {"word": "...", "tip": "..."},
  "chips": ["...", "...", "..."]
}`;
  }

  function extractJson(text) {
    if (!text) throw new Error('Empty AI response');
    const cleaned = text.trim().replace(/^```json\s*/i, '').replace(/```$/, '').trim();
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start === -1 || end === -1) throw new Error('No JSON object found');
    return JSON.parse(cleaned.slice(start, end + 1));
  }

  async function callGeminiTutor({ text, audioBase64, audioMime }) {
    const apiKey = (state.apiKey || '').trim();
    const model = state.model || 'gemini-3.5-flash-lite';
    if (!apiKey || !navigator.onLine) {
      throw new Error('offline');
    }

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

    const recent = state.chatHistory
      .filter((m) => m.role === 'user' || m.role === 'tutor')
      .slice(-8)
      .map((m) => ({
        role: m.role === 'tutor' ? 'model' : 'user',
        parts: [{ text: m.role === 'tutor' ? m.reply : m.text }]
      }));

    const userParts = [];
    if (audioBase64 && audioMime) {
      userParts.push({
        inlineData: {
          mimeType: audioMime,
          data: audioBase64
        }
      });
      userParts.push({
        text: 'Listen to this learner audio carefully. In "transcript", transcribe VERBATIM what they ACTUALLY said (keep mistakes and mixed Chinese; DO NOT auto-correct or invent words; use [聽不清楚] if unclear). If there was a clear mistake, put a gentle natural alternative in "betterSay". Then respond warmly in "reply".'
      });
    } else {
      userParts.push({ text: text || '' });
    }

    const body = {
      systemInstruction: {
        parts: [{ text: buildGeminiSystemPrompt() }]
      },
      contents: [...recent, { role: 'user', parts: userParts }],
      generationConfig: {
        temperature: audioBase64 ? 0.3 : 0.7,
        maxOutputTokens: 480,
        responseMimeType: 'application/json'
      }
    };

    const controller = new AbortController();
    const timeoutMs = audioBase64 ? API_AUDIO_TIMEOUT_MS : API_TEXT_TIMEOUT_MS;
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey
        },
        body: JSON.stringify(body),
        signal: controller.signal
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = await res.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const parsed = extractJson(rawText);
      return { ...parsed, source: 'ai' };
    } finally {
      clearTimeout(timer);
    }
  }

  // --- Unified Turn Orchestrator (Auto Online ↔ Offline) ---
  async function handleTurn({ text, audioBase64, audioMime, viaAudio }) {
    if (isBusy) return;
    isBusy = true;
    el.btnSend.disabled = true;

    const userMsg = {
      role: 'user',
      text: viaAudio ? '（語音訊息，分析發音中…）' : text,
      viaAudio: Boolean(viaAudio)
    };
    state.chatHistory.push(userMsg);
    const userRowIdx = state.chatHistory.length - 1;
    appendMessageDOM(userMsg, userRowIdx);
    scrollToBottom();
    showTypingBubble();

    let result = null;
    const canTryAI = navigator.onLine && Boolean((state.apiKey || '').trim());

    if (canTryAI) {
      setMode('switching', 'AI 思考中…');
      try {
        result = await callGeminiTutor({ text, audioBase64, audioMime });
        setMode('online', 'AI 即時外師');
        lastAnnouncedNetMode = 'online';
      } catch (err) {
        setMode('offline', '已自動切離線');
        showToast('📶 訊號不穩，已無感切換離線外師不中斷', 2800);
        announceModeInHeadphones('offline');
        if (viaAudio) {
          // Offline fallback cannot inspect waveform
          result = {
            reply: 'Sorry, my signal dropped for a second! I saved your turn — try typing or tap a quick phrase below so we keep going!',
            simpleExplain: 'No internet right now. Let us keep talking with the buttons below!',
            zhHint: '剛剛網路剛好斷一下，離線無法辨識這段錄音；你可以先點下方快速回覆繼續練，或按發音卡片的「我試唸一次」聽自己聲音！',
            focusWords: ['no rush'],
            pronounce: null,
            chips: ['Let us keep practicing!', 'Can we do another line?'],
            source: 'offline'
          };
        } else {
          result = buildOfflineReply(text);
        }
      }
    } else {
      setMode('offline');
      await new Promise((r) => setTimeout(r, 380));
      result = buildOfflineReply(text);
    }

    // Update audio transcript if Gemini returned one
    if (viaAudio && result.transcript) {
      userMsg.text = result.transcript;
      userMsg.sourceNote = '逐字聽寫（保留原句）';
      renderAllMessages();
    } else if (viaAudio && result.source === 'offline') {
      userMsg.text = '（語音錄製完成・離線中）';
      renderAllMessages();
    } else {
      recordWordsUsedFromText(userMsg.text);
    }

    removeTypingBubble();

    const transcriptStr = (result.transcript || '').trim();
    const audioFailed = viaAudio && (
      result.source !== 'ai' ||
      !transcriptStr ||
      /^\[?\s*聽不清楚\s*\]?$/.test(transcriptStr)
    );
    const isMeaningfulTurn = !audioFailed;

    if (isMeaningfulTurn) {
      state.totalTurns += 1;
      state.comfortStreak += 1;
      maybeLevelUp();
    }

    const tutorMsg = {
      role: 'tutor',
      reply: result.reply || 'Tell me a little more!',
      simpleExplain: result.simpleExplain || result.reply || '',
      zhHint: result.zhHint || '',
      betterSay: (result.betterSay && String(result.betterSay).trim()) || '',
      focusWords: Array.isArray(result.focusWords) ? result.focusWords : [],
      pronounce: result.pronounce && result.pronounce.word ? result.pronounce : null,
      source: result.source || 'offline',
      showSimple: false,
      showZh: false
    };

    state.chatHistory.push(tutorMsg);
    if (tutorMsg.source === 'ai') {
      saveLineToOfflineVault(tutorMsg);
    }
    recordWordsSeen(tutorMsg.focusWords);
    appendMessageDOM(tutorMsg, state.chatHistory.length - 1);
    renderChips(result.chips);
    updateHeaderUI();
    persistSave(false);
    scrollToBottom();

    isBusy = false;
    el.btnSend.disabled = false;

    if (handsFreeActive) {
      setHandsFreeStatus('🔊 外師正在回應你…');
      speakText(tutorMsg.reply, null, scheduleNextHandsFreeListen);
    } else if (state.autoSpeak) {
      speakText(tutorMsg.reply);
    }
  }

  function sendUserText(raw) {
    const text = (raw || '').trim();
    if (!text) return;
    el.msgInput.value = '';
    el.msgInput.style.height = 'auto';
    handleTurn({ text, viaAudio: false });
  }

  // --- Audio Recording (iPhone Safari safe MIME detection) ---
  function pickSupportedAudioMime() {
    if (typeof MediaRecorder === 'undefined') return '';
    const candidates = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg'];
    for (const mime of candidates) {
      if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(mime)) {
        return mime;
      }
    }
    return '';
  }

  function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const res = String(reader.result || '');
        const comma = res.indexOf(',');
        resolve(comma >= 0 ? res.slice(comma + 1) : res);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  function getHandsFreeSilenceSec() {
    const val = Number(state.hfSeconds) || 8;
    if (val <= 6) return 2.2;
    if (val >= 12) return 4.0;
    return 3.0;
  }

  let vadTimer = null;
  let vadSource = null;
  let vadAnalyser = null;

  function cleanupVad() {
    if (vadTimer) {
      clearInterval(vadTimer);
      vadTimer = null;
    }
    if (vadSource) {
      try { vadSource.disconnect(); } catch (_) {}
      vadSource = null;
    }
    vadAnalyser = null;
  }

  async function startChatRecording(autoStopForHandsFree) {
    if (isBusy) return;

    // If offline or no API key, guide user to self-mirror playback right away
    if (!navigator.onLine || !(state.apiKey || '').trim()) {
      const lastTutor = [...state.chatHistory].reverse().find((m) => m.role === 'tutor');
      const word = lastTutor?.pronounce?.word || 'available';
      const tip = lastTutor?.pronounce?.tip || '目前是離線模式，可以先錄音聽自己的聲音跟外師示範比對！填入 Gemini API Key 後連網時，AI 就能直接聽你的發音並糾正嘴型。';
      openMirrorModal(word, tip);
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showToast('此瀏覽器不支援錄音（iPhone 請用 HTTPS 網址開啟）');
      if (handsFreeActive) stopHandsFree();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = pickSupportedAudioMime();
      mediaRecorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
      audioChunks = [];
      recordCanceled = false;
      recordSeconds = 0;

      const silenceLimitMs = getHandsFreeSilenceSec() * 1000;
      const noSpeechWaitMs = 16000; // Wait calmly if learner hasn't started speaking yet
      const maxCapSec = autoStopForHandsFree ? 45 : 60;
      const startedAt = Date.now();
      let hasSpoken = false;
      let lastSpeechAt = startedAt;
      let skippedEmpty = false;

      // Setup lightweight Voice Activity Detection (VAD) for natural pause handling
      let usingVad = false;
      if (autoStopForHandsFree) {
        try {
          const Ctx = window.AudioContext || window.webkitAudioContext;
          if (Ctx) {
            if (!audioCtx) audioCtx = new Ctx();
            if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
            vadSource = audioCtx.createMediaStreamSource(stream);
            vadAnalyser = audioCtx.createAnalyser();
            vadAnalyser.fftSize = 512;
            vadSource.connect(vadAnalyser);
            usingVad = true;
          }
        } catch (_) {
          cleanupVad();
          usingVad = false;
        }
      }

      mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) audioChunks.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        cleanupVad();
        stream.getTracks().forEach((t) => t.stop());
        clearInterval(recordTimer);
        el.recordingBar.classList.add('hidden');
        el.inputRow.classList.remove('hidden');

        if (recordCanceled || skippedEmpty || audioChunks.length === 0) {
          if (skippedEmpty && handsFreeActive && !isBusy) {
            setHandsFreeStatus('沒聽到聲音，先暫停免手控（想練再點 🎧）');
            stopHandsFree();
          }
          return;
        }
        const actualMime = mediaRecorder.mimeType || mime || 'audio/mp4';
        const blob = new Blob(audioChunks, { type: actualMime });
        const base64 = await blobToBase64(blob);
        if (handsFreeActive) setHandsFreeStatus('🤔 外師正在逐字聽懂你的英文…');
        handleTurn({ audioBase64: base64, audioMime: actualMime, viaAudio: true });
      };

      mediaRecorder.start();
      el.inputRow.classList.add('hidden');
      el.recordingBar.classList.remove('hidden');
      el.recLabel.textContent = autoStopForHandsFree
        ? '🎙️ 等你開口慢慢說…'
        : '正在聽你說英文… 0:00';
      if (autoStopForHandsFree) setHandsFreeStatus('🎙️ 等你開口慢慢說（講完停頓會自動送出）');

      if (autoStopForHandsFree && usingVad && vadAnalyser) {
        const dataArr = new Uint8Array(vadAnalyser.fftSize);
        const SPEECH_RMS_THRESHOLD = 0.022;
        let activeFrames = 0;

        vadTimer = setInterval(() => {
          if (!mediaRecorder || mediaRecorder.state !== 'recording') return;
          vadAnalyser.getByteTimeDomainData(dataArr);
          let sumSq = 0;
          for (let i = 0; i < dataArr.length; i++) {
            const norm = (dataArr[i] - 128) / 128;
            sumSq += norm * norm;
          }
          const rms = Math.sqrt(sumSq / dataArr.length);
          const now = Date.now();

          if (rms >= SPEECH_RMS_THRESHOLD) {
            activeFrames += 1;
            if (activeFrames >= 2) {
              hasSpoken = true;
              lastSpeechAt = now;
              el.recLabel.textContent = '🎙️ 聽到囉，慢慢講完沒關係…';
              setHandsFreeStatus('🎙️ 聽到囉，慢慢講完沒關係…');
            }
          } else {
            activeFrames = 0;
            if (hasSpoken) {
              const silentMs = now - lastSpeechAt;
              const leftSec = Math.max(0, (silenceLimitMs - silentMs) / 1000).toFixed(1);
              if (silentMs >= 600) {
                el.recLabel.textContent = `⏸️ 思考中…再安靜 ${leftSec} 秒送出`;
                setHandsFreeStatus(`⏸️ 思考中…（再安靜 ${leftSec} 秒送出，繼續講就會取消）`);
              }
              if (silentMs >= silenceLimitMs) {
                stopChatRecording(false);
              }
            } else if (now - startedAt >= noSpeechWaitMs) {
              skippedEmpty = true;
              stopChatRecording(true);
            }
          }
        }, 100);
      }

      recordTimer = setInterval(() => {
        recordSeconds += 1;
        if (!autoStopForHandsFree) {
          const m = Math.floor(recordSeconds / 60);
          const s = String(recordSeconds % 60).padStart(2, '0');
          el.recLabel.textContent = `正在聽你說英文… ${m}:${s}`;
        } else if (!usingVad) {
          const left = Math.max(0, (Number(state.hfSeconds) || 8) + 6 - recordSeconds);
          el.recLabel.textContent = `🎙️ 自動聽你說（剩 ${left} 秒）`;
          setHandsFreeStatus(`🎙️ 說英文中…剩 ${left} 秒自動送出`);
          if (left <= 0) {
            stopChatRecording(false);
            return;
          }
        }
        if (recordSeconds >= maxCapSec) {
          stopChatRecording(false);
        }
      }, 1000);
    } catch (e) {
      cleanupVad();
      showToast('無法開啟麥克風，請允許 Safari 麥克風權限');
      if (handsFreeActive) stopHandsFree();
    }
  }

  function stopChatRecording(cancel) {
    recordCanceled = Boolean(cancel);
    cleanupVad();
    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
      mediaRecorder.stop();
    } else {
      clearInterval(recordTimer);
      el.recordingBar.classList.add('hidden');
      el.inputRow.classList.remove('hidden');
    }
  }

  // --- Mirror Self-Playback Modal (Works 100% Offline!) ---
  function openMirrorModal(word, tip) {
    activeMirrorWord = word;
    el.mirrorWord.textContent = word;
    el.mirrorTip.textContent = tip || '先按慢速示範聽一次，放鬆嘴型跟著唸！';
    el.mirrorPlaybackBox.classList.add('hidden');
    el.btnMirrorRecord.textContent = '🎙️ 錄下我的聲音';
    el.mirrorModal.classList.remove('hidden');
  }

  function closeMirrorModal() {
    el.mirrorModal.classList.add('hidden');
    if (mirrorRecorder && mirrorRecorder.state !== 'inactive') {
      mirrorRecorder.stop();
    }
  }

  async function toggleMirrorRecord() {
    if (mirrorRecorder && mirrorRecorder.state === 'recording') {
      mirrorRecorder.stop();
      el.btnMirrorRecord.textContent = '🎙️ 再錄一次';
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showToast('請使用 HTTPS 網址並允許麥克風權限');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = pickSupportedAudioMime();
      mirrorRecorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
      mirrorChunks = [];

      mirrorRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) mirrorChunks.push(e.data);
      };

      mirrorRecorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        if (mirrorChunks.length === 0) return;
        if (mirrorAudioUrl) URL.revokeObjectURL(mirrorAudioUrl);
        const blob = new Blob(mirrorChunks, { type: mirrorRecorder.mimeType || mime || 'audio/mp4' });
        mirrorAudioUrl = URL.createObjectURL(blob);
        el.mirrorPlaybackBox.classList.remove('hidden');
        el.btnMirrorRecord.textContent = '🎙️ 再錄一次';
      };

      mirrorRecorder.start();
      el.btnMirrorRecord.textContent = '⏹️ 唸好了（點我停止）';
    } catch (e) {
      showToast('無法開啟麥克風，請檢查權限');
    }
  }

  // --- Sheets ---
  function openSheet(sheetEl) {
    closeAllSheets();
    el.sheetBackdrop.classList.remove('hidden');
    sheetEl.classList.remove('hidden');
  }

  function closeAllSheets() {
    el.sheetBackdrop.classList.add('hidden');
    [el.sheetScenarios, el.sheetWords, el.sheetSettings].forEach((s) => s.classList.add('hidden'));
  }

  function renderScenarioSheet() {
    const list = window.ARES_SCENARIOS || [];
    el.scenarioList.innerHTML = '';
    list.forEach((s) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `scenario-card ${s.id === state.currentScenarioId ? 'active' : ''}`;
      btn.innerHTML = `
        <div class="scenario-icon">${s.icon}</div>
        <div class="scenario-info">
          <div class="scenario-title">${escapeHtml(s.title)}</div>
          <div class="scenario-sub">${escapeHtml(s.subtitle)}</div>
        </div>
        <div class="scenario-lvl">${escapeHtml(s.level)}</div>
      `;
      btn.addEventListener('click', () => {
        closeAllSheets();
        startScenario(s.id, true);
      });
      el.scenarioList.appendChild(btn);
    });
  }

  function renderWordGarden() {
    const entries = Object.values(state.wordMemory);
    const struggling = entries.filter((w) => getWordStage(w) === 'struggling');
    const learning = entries.filter((w) => getWordStage(w) === 'learning');
    const mastered = entries.filter((w) => getWordStage(w) === 'mastered');

    el.wordStats.innerHTML = `
      <div class="stat-box"><div class="stat-num">${struggling.length}</div><div class="stat-label">曾卡住</div></div>
      <div class="stat-box"><div class="stat-num">${learning.length}</div><div class="stat-label">接觸中</div></div>
      <div class="stat-box"><div class="stat-num">${mastered.length}</div><div class="stat-label">已吸收</div></div>
    `;

    let filtered = entries;
    if (wordFilter === 'struggling') filtered = struggling;
    if (wordFilter === 'learning') filtered = learning;
    if (wordFilter === 'mastered') filtered = mastered;

    el.wordList.innerHTML = '';
    if (filtered.length === 0) {
      el.wordList.innerHTML = '<p class="sheet-intro" style="text-align:center;margin-top:20px;">這個分類還沒有字，先多跟外師聊幾句吧！</p>';
      return;
    }

    const stageLabel = {
      struggling: '曾卡住・會再出現',
      learning: '接觸中',
      mastered: '已自然吸收'
    };

    filtered.forEach((entry) => {
      const st = getWordStage(entry);
      const item = document.createElement('div');
      item.className = 'word-item';
      item.innerHTML = `
        <div class="word-item-top">
          <span class="word-head">${escapeHtml(entry.word)}</span>
          <span class="word-stage stage-${st}">${stageLabel[st]}</span>
        </div>
        <div class="word-meaning">${escapeHtml(entry.zh || '')} ${entry.simple ? `· <em>${escapeHtml(entry.simple)}</em>` : ''}</div>
        ${entry.tip ? `<div class="word-tip">👄 ${escapeHtml(entry.tip)}</div>` : ''}
      `;
      item.addEventListener('click', () => speakText(entry.word, 0.78));
      el.wordList.appendChild(item);
    });
  }

  function hydrateSettingsSheet() {
    el.apiKeyInput.value = state.apiKey || '';
    el.modelSelect.value = state.model || 'gemini-3.5-flash-lite';
    el.tutorNameInput.value = state.tutorName || 'Ares';
    el.tutorStyleSelect.value = state.tutorStyle || 'warm';
    el.accentSelect.value = state.accent || 'en-US';
    if (el.aiTtsToggle) el.aiTtsToggle.checked = state.aiTtsEnabled !== false;
    if (el.aiVoiceSelect) el.aiVoiceSelect.value = state.aiVoiceName || 'Sulafat';
    populateVoiceOptions();
    el.voiceSelect.value = state.voiceName || '';
    el.speechRateSelect.value = String(state.speechRate || 0.88);
    el.autoSpeakToggle.checked = state.autoSpeak !== false;
    el.hfSecondsSelect.value = String(state.hfSeconds || 8);
    el.apiStatusLine.textContent = state.apiKey
      ? '已儲存金鑰 — 有網路自動使用 AI 外師，斷網自動守護。'
      : '尚未設定金鑰 — 目前以離線情境引擎守護學習。';
    updateSaveTimeLabel();
    refreshTtsCacheInfo();
  }

  async function discoverFlashModel(key) {
    try {
      const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models', {
        headers: { 'x-goog-api-key': key }
      });
      if (!res.ok) return null;
      const data = await res.json();
      const models = (data.models || []).filter((m) =>
        (m.supportedGenerationMethods || []).includes('generateContent') &&
        /flash/i.test(m.name || '') &&
        !/image|tts|audio-only|embedding|veo/i.test(m.name || '')
      );
      if (!models.length) return null;
      // Prefer newest flash-lite or flash model
      models.sort((a, b) => (b.name || '').localeCompare(a.name || ''));
      return models[0].name.replace(/^models\//, '');
    } catch (_) {
      return null;
    }
  }

  function ensureModelOption(modelId) {
    const exists = Array.from(el.modelSelect.options).some((o) => o.value === modelId);
    if (!exists) {
      const opt = document.createElement('option');
      opt.value = modelId;
      opt.textContent = `${modelId}（自動偵測可用）`;
      el.modelSelect.insertBefore(opt, el.modelSelect.firstChild);
    }
    el.modelSelect.value = modelId;
  }

  async function tryGeneratePing(key, model) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': key
          },
          body: JSON.stringify({ contents: [{ parts: [{ text: 'Say hi in 2 words.' }] }] }),
          signal: controller.signal
        }
      );
      clearTimeout(timer);
      return res;
    } catch (e) {
      clearTimeout(timer);
      throw e;
    }
  }

  async function testGeminiConnection() {
    const key = el.apiKeyInput.value.trim();
    let model = el.modelSelect.value;
    if (!key) {
      el.apiStatusLine.textContent = '請先貼上 Gemini API Key 再測試。';
      return;
    }
    el.apiStatusLine.textContent = '測試連線中…';
    try {
      let res = await tryGeneratePing(key, model);
      if (res.status === 404) {
        el.apiStatusLine.textContent = `模型 ${model} 已停用，正在自動尋找最新可用模型…`;
        const autoModel = await discoverFlashModel(key);
        if (autoModel && autoModel !== model) {
          model = autoModel;
          ensureModelOption(model);
          res = await tryGeneratePing(key, model);
          if (res.ok) {
            state.model = model;
            state.apiKey = key;
            persistSave(false);
            evaluateBaselineMode();
            el.apiStatusLine.textContent = `✅ 連線成功！已自動切換並儲存為 ${model}`;
            return;
          }
        }
      }
      if (!res.ok) {
        let detail = '';
        try {
          const errJson = await res.json();
          detail = errJson?.error?.message || '';
        } catch (_) {}
        const shortDetail = detail ? `：${detail.slice(0, 90)}` : '';
        el.apiStatusLine.textContent = `⚠️ 連線失敗（HTTP ${res.status}${shortDetail}）`;
        return;
      }
      state.model = model;
      state.apiKey = key;
      persistSave(false);
      evaluateBaselineMode();
      el.apiStatusLine.textContent = `✅ 連線成功（${model}）！已自動儲存啟用 AI 外師。`;
    } catch (e) {
      const reason = e && e.name === 'AbortError' ? '逾時未回應' : (e?.message || '網路異常');
      el.apiStatusLine.textContent = `⚠️ 連線失敗（${reason}）`;
    }
  }

  // --- Backup Export / Import ---
  function exportSaveFile() {
    persistSave(false);
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateTag = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `ares-english-backup-${dateTag}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('📦 已匯出備份檔');
  }

  function handleImportFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        state = mergeSave(parsed);
        persistSave(false);
        updateHeaderUI();
        evaluateBaselineMode();
        renderAllMessages();
        hydrateSettingsSheet();
        showToast('✅ 已成功匯入學習進度！');
      } catch (e) {
        showToast('⚠️ 備份檔格式錯誤，無法匯入');
      }
    };
    reader.readAsText(file);
  }

  // --- Event Wiring ---
  el.btnSend.addEventListener('click', () => sendUserText(el.msgInput.value));
  el.msgInput.addEventListener('input', () => {
    el.msgInput.style.height = 'auto';
    el.msgInput.style.height = `${Math.min(el.msgInput.scrollHeight, 112)}px`;
  });
  el.msgInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendUserText(el.msgInput.value);
    }
  });

  el.btnSoundToggle.addEventListener('click', toggleSoundMode);
  el.btnMic.addEventListener('click', () => startChatRecording(false));
  el.btnHandsFree.addEventListener('click', toggleHandsFree);
  el.btnStopHandsFree.addEventListener('click', stopHandsFree);
  const applyAudioSettings = (toastMsg) => {
    state.accent = el.accentSelect.value || 'en-US';
    state.aiTtsEnabled = el.aiTtsToggle ? Boolean(el.aiTtsToggle.checked) : true;
    state.aiVoiceName = (el.aiVoiceSelect && el.aiVoiceSelect.value) || 'Sulafat';
    state.voiceName = el.voiceSelect.value || '';
    state.speechRate = Number(el.speechRateSelect.value) || 0.88;
    state.autoSpeak = Boolean(el.autoSpeakToggle.checked);
    state.hfSeconds = Number(el.hfSecondsSelect.value) || 8;
    persistSave(false);
    if (toastMsg) showToast(toastMsg, 2000);
  };
  el.accentSelect.addEventListener('change', () => {
    populateVoiceOptions();
    applyAudioSettings(`✅ 已套用口音：${el.accentSelect.value}`);
  });
  if (el.aiTtsToggle) {
    el.aiTtsToggle.addEventListener('change', () => {
      applyAudioSettings(el.aiTtsToggle.checked ? '✨ 已開啟 AI 真人級語音' : '已切換為手機內建聲音');
    });
  }
  if (el.aiVoiceSelect) {
    el.aiVoiceSelect.addEventListener('change', () => {
      applyAudioSettings(`✅ 已套用 AI 音色：${el.aiVoiceSelect.value}`);
    });
  }
  el.voiceSelect.addEventListener('change', () => {
    const label = el.voiceSelect.value || '自動推薦最自然的聲音';
    applyAudioSettings(`✅ 已套用備援聲音：${label}`);
  });
  el.speechRateSelect.addEventListener('change', () => {
    applyAudioSettings('✅ 已更新朗讀速度');
  });
  el.autoSpeakToggle.addEventListener('change', () => {
    applyAudioSettings(el.autoSpeakToggle.checked ? '✅ 已開啟自動唸出' : '已關閉自動唸出');
  });
  el.hfSecondsSelect.addEventListener('change', () => {
    applyAudioSettings('✅ 已更新自動聆聽秒數');
  });
  const previewAiVoice = () => {
    applyAudioSettings();
    const tutorName = (el.tutorNameInput.value || state.tutorName || 'Ares').trim();
    const sample = `Hello! I am ${tutorName}, your English teacher. How was your day today? Let us practice a little together, no rush at all!`;
    if (!(state.apiKey || '').trim()) {
      showToast('請先填寫上方 Gemini API Key 才能試聽 AI 真人聲音', 3000);
      return;
    }
    showToast('🎧 正在生成 AI 真人試聽…', 1800);
    speakText(
      sample,
      Number(el.speechRateSelect.value) || 0.88,
      null,
      {
        accent: el.accentSelect.value || 'en-US',
        aiVoiceName: (el.aiVoiceSelect && el.aiVoiceSelect.value) || 'Sulafat',
        forceAi: true
      }
    );
  };
  const previewDeviceVoice = () => {
    applyAudioSettings();
    const tutorName = (el.tutorNameInput.value || state.tutorName || 'Ares').trim();
    const sample = `Hello! I am ${tutorName}, your English teacher. How was your day today? Let us practice a little together, no rush at all!`;
    playSoftBeep();
    speakText(
      sample,
      Number(el.speechRateSelect.value) || 0.88,
      null,
      {
        accent: el.accentSelect.value || 'en-US',
        voiceName: el.voiceSelect.value || '',
        forceDevice: true
      }
    );
  };
  if (el.btnPreviewAiVoice) el.btnPreviewAiVoice.addEventListener('click', previewAiVoice);
  if (el.btnPrefetchScenarioTts) {
    let prefetchBusy = false;
    el.btnPrefetchScenarioTts.addEventListener('click', async () => {
      if (prefetchBusy) return;
      if (!(state.apiKey || '').trim()) {
        showToast('請先填寫上方 Gemini API Key 才能預存 AI 真人語音', 3000);
        return;
      }
      if (navigator.onLine === false) {
        showToast('目前離線，請連網後再預存內建句子', 2800);
        return;
      }
      const list = window.ARES_SCENARIOS || [];
      const uniq = new Set();
      list.forEach((s) => {
        if (s.opening && s.opening.reply) uniq.add(s.opening.reply);
        (s.turns || []).forEach((t) => { if (t && t.reply) uniq.add(t.reply); });
        (s.fallbackTurns || []).forEach((t) => { if (t && t.reply) uniq.add(t.reply); });
      });
      const lines = Array.from(uniq);
      if (!lines.length) return;

      prefetchBusy = true;
      const origLabel = el.btnPrefetchScenarioTts.textContent;
      el.btnPrefetchScenarioTts.disabled = true;
      const voiceName = (el.aiVoiceSelect && el.aiVoiceSelect.value) || state.aiVoiceName || 'Sulafat';
      const accent = (el.accentSelect && el.accentSelect.value) || state.accent || 'en-US';
      const rate = Number(el.speechRateSelect && el.speechRateSelect.value) || Number(state.speechRate) || 0.88;

      let done = 0;
      let failed = 0;
      try {
        for (let i = 0; i < lines.length; i++) {
          el.btnPrefetchScenarioTts.textContent = `⏳ ${i + 1}/${lines.length}`;
          try {
            await synthesizeGeminiTts(lines[i], voiceName, accent, rate);
            done += 1;
          } catch (_) {
            failed += 1;
          }
        }
        await refreshTtsCacheInfo();
        showToast(
          failed === 0
            ? `✅ 已把 ${done} 句內建情境存成 ${voiceName} 離線真人聲！`
            : `已預存 ${done} 句（${failed} 句暫時失敗，可再點一次補齊）`,
          3600
        );
      } finally {
        prefetchBusy = false;
        el.btnPrefetchScenarioTts.disabled = false;
        el.btnPrefetchScenarioTts.textContent = origLabel;
      }
    });
  }
  if (el.btnClearTtsCache) {
    el.btnClearTtsCache.addEventListener('click', async () => {
      if (!confirm('確定要清除存在手機裡的 AI 離線語音快取嗎？（不會刪除你的對話紀錄與單字花園）')) return;
      await idbClearTtsClips();
      showToast('✅ 已清除 AI 離線語音快取');
    });
  }
  if (el.btnPreviewVoice) el.btnPreviewVoice.addEventListener('click', previewDeviceVoice);
  el.btnTestVoice.addEventListener('click', () => {
    if (el.aiTtsToggle && el.aiTtsToggle.checked && (state.apiKey || '').trim() && navigator.onLine !== false) {
      previewAiVoice();
    } else {
      previewDeviceVoice();
    }
  });
  el.btnCancelRec.addEventListener('click', () => stopChatRecording(true));
  el.btnStopSendRec.addEventListener('click', () => stopChatRecording(false));

  el.btnScenarios.addEventListener('click', () => {
    renderScenarioSheet();
    openSheet(el.sheetScenarios);
  });
  el.btnWords.addEventListener('click', () => {
    renderWordGarden();
    openSheet(el.sheetWords);
  });
  el.btnSettings.addEventListener('click', () => {
    hydrateSettingsSheet();
    openSheet(el.sheetSettings);
  });
  el.btnQuickRestart.addEventListener('click', () => {
    if (state.chatHistory.length > 2) {
      if (!confirm('要清空目前畫面，開始一段全新對話嗎？（API 金鑰、聲音設定、單字花園、離線句庫與程度都會保留）')) return;
    }
    startScenario(state.currentScenarioId, true);
    showToast('✨ 已清空舊對話，開始全新一輪！');
  });

  el.sheetBackdrop.addEventListener('click', closeAllSheets);
  document.querySelectorAll('.sheet-close').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-close');
      if (target) closeAllSheets();
    });
  });

  el.wordFilters.querySelectorAll('.filter-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      el.wordFilters.querySelectorAll('.filter-chip').forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      wordFilter = chip.getAttribute('data-filter') || 'all';
      renderWordGarden();
    });
  });

  el.btnTestApi.addEventListener('click', testGeminiConnection);
  el.btnSaveSettings.addEventListener('click', () => {
    state.apiKey = el.apiKeyInput.value.trim();
    state.model = el.modelSelect.value;
    state.tutorName = el.tutorNameInput.value.trim() || 'Ares';
    state.tutorStyle = el.tutorStyleSelect.value;
    state.accent = el.accentSelect.value || 'en-US';
    state.aiTtsEnabled = el.aiTtsToggle ? Boolean(el.aiTtsToggle.checked) : true;
    state.aiVoiceName = (el.aiVoiceSelect && el.aiVoiceSelect.value) || 'Sulafat';
    state.voiceName = el.voiceSelect.value || '';
    state.speechRate = Number(el.speechRateSelect.value) || 0.88;
    state.autoSpeak = Boolean(el.autoSpeakToggle.checked);
    state.hfSeconds = Number(el.hfSecondsSelect.value) || 8;
    persistSave(false);
    updateHeaderUI();
    evaluateBaselineMode();
    closeAllSheets();
    showToast('✅ 設定已儲存');
  });

  el.btnManualSave.addEventListener('click', () => persistSave(true));
  el.btnExportSave.addEventListener('click', exportSaveFile);
  el.btnImportSave.addEventListener('click', () => el.importFileInput.click());
  el.importFileInput.addEventListener('change', (e) => {
    handleImportFile(e.target.files?.[0]);
    e.target.value = '';
  });
  const btnResetStats = document.getElementById('btnResetStats');
  if (btnResetStats) {
    btnResetStats.addEventListener('click', () => {
      if (!confirm('要把「已自然聊了回合數、連續順暢次數、目前自動程度」歸零重算嗎？\n（你的 API 金鑰、聲音設定、單字花園、離線句庫都會完整保留！）')) return;
      state.totalTurns = 0;
      state.comfortStreak = 0;
      state.adaptiveLevelIdx = 0;
      persistSave(false);
      updateHeaderUI();
      showToast('✅ 回合統計已歸零，其他資料全部完整保留！');
    });
  }

  el.btnCloseMirror.addEventListener('click', closeMirrorModal);
  el.btnMirrorPlayModel.addEventListener('click', () => {
    if (activeMirrorWord) speakText(activeMirrorWord, 0.72);
  });
  el.btnMirrorRecord.addEventListener('click', toggleMirrorRecord);
  el.btnMirrorPlayMine.addEventListener('click', () => {
    if (!mirrorAudioUrl) return;
    const audio = new Audio(mirrorAudioUrl);
    audio.play().catch(() => showToast('播放失敗，請確認靜音開關'));
  });

  // Register Service Worker only on HTTP/HTTPS
  if ('serviceWorker' in navigator && /^https?:$/i.test(location.protocol)) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  // --- Boot ---
  evaluateBaselineMode();
  updateHeaderUI();

  if (state.chatHistory.length > 0) {
    renderAllMessages();
    const scenario = getScenario(state.currentScenarioId);
    const lastTurnIdx = Math.max(0, (state.scenarioTurnMap[scenario.id] || 1) - 1);
    renderChips(scenario.turns[lastTurnIdx]?.chips || []);
  } else {
    startScenario(state.currentScenarioId || 'daily_chat', true);
  }
})();
