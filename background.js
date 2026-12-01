/*
 * 自动网页翻译（中文）— 后台服务
 *
 * 翻译通道：
 *   1) Bing 翻译网页版公开接口（主通道，免费、无需密钥）
 *   2) MyMemory 公共接口（兜底通道）
 *
 * 页面文本只在翻译请求时发送给上述服务，不做任何持久化上传。
 */

const DEFAULTS = { autoTranslate: true, targetLang: 'zh-CN' };
const BING_TARGETS = {
  'zh-CN': 'zh-Hans',
  'zh-TW': 'zh-Hant',
  en: 'en',
  ja: 'ja',
  ko: 'ko',
  fr: 'fr',
  de: 'de',
  es: 'es',
  ru: 'ru'
};
const MYMEMORY_TARGETS = {
  'zh-CN': 'zh-CN',
  'zh-TW': 'zh-TW',
  en: 'en-GB',
  ja: 'ja-JP',
  ko: 'ko-KR',
  fr: 'fr-FR',
  de: 'de-DE',
  es: 'es-ES',
  ru: 'ru-RU'
};

let bingSession = null;
const cache = new Map();

chrome.runtime.onInstalled.addListener(async () => {
  const current = await chrome.storage.sync.get(DEFAULTS);
  await chrome.storage.sync.set(current);
});

chrome.runtime.onStartup.addListener(() => {
  bingSession = null;
  cache.clear();
});

function normalizeText(text) {
  return String(text || '').replace(/\s+/g, ' ').trim();
}

function cacheGet(key) {
  if (!cache.has(key)) return undefined;
  const value = cache.get(key);
  cache.delete(key);
  cache.set(key, value);
  return value;
}

function cacheSet(key, value) {
  if (cache.size >= 800) {
    const oldest = cache.keys().next().value;
    cache.delete(oldest);
  }
  cache.set(key, value);
}

function splitLongText(text, limit = 900) {
  if (text.length <= limit) return [text];
  const chunks = [];
  let rest = text;
  while (rest.length > limit) {
    let cut = -1;
    const window = rest.slice(0, limit);
    for (const mark of ['. ', '! ', '? ', '; ', '。', '！', '？', '；', '\n']) {
      const at = window.lastIndexOf(mark);
      if (at > cut) cut = at + mark.length;
    }
    if (cut < limit * 0.5) cut = limit;
    chunks.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) chunks.push(rest);
  return chunks.filter(Boolean);
}

async function withTimeout(promise, ms, label) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(label + ' timeout')), ms);
  });
  try {
    return await Promise.race([promise, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

async function refreshBingSession() {
  const response = await withTimeout(
    fetch('https://cn.bing.com/translator', {
      credentials: 'include',
      headers: {
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8'
      },
      cache: 'no-store'
    }),
    15000,
    'Bing session'
  );
  if (!response.ok) throw new Error('Bing session HTTP ' + response.status);
  const html = await response.text();
  const ig = html.match(/IG:"([A-Fa-f0-9]+)"/)?.[1];
  const helper = html.match(/params_AbusePreventionHelper\s*=\s*\[(\d+)\s*,\s*"([^"]+)"/);
  if (!ig || !helper) throw new Error('Bing session token not found');
  bingSession = {
    ig,
    key: helper[1],
    token: helper[2],
    createdAt: Date.now()
  };
  return bingSession;
}

async function getBingSession(force) {
  const expired = !bingSession || Date.now() - bingSession.createdAt > 50 * 60 * 1000;
  if (force || expired) return refreshBingSession();
  return bingSession;
}

async function bingTranslateChunk(text, targetLang) {
  const target = BING_TARGETS[targetLang] || 'zh-Hans';
  for (let attempt = 0; attempt < 2; attempt++) {
    const session = await getBingSession(attempt > 0);
    const url = 'https://cn.bing.com/ttranslatev3?isVertical=1&&IG=' +
      encodeURIComponent(session.ig) + '&IID=translator.5023.1';
    const body = new URLSearchParams({
      fromLang: 'auto-detect',
      to: target,
      text,
      token: session.token,
      key: session.key
    });
    const response = await withTimeout(
      fetch(url, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Accept': 'application/json, text/plain, */*',
          'Referer': 'https://cn.bing.com/translator'
        },
        body: body.toString()
      }),
      15000,
      'Bing translate'
    );
    const raw = await response.text();
    let data;
    try {
      data = JSON.parse(raw);
    } catch {
      throw new Error('Bing non-JSON response');
    }
    if (data && data.statusCode === 205) {
      bingSession = null;
      continue;
    }
    if (Array.isArray(data) && data[0]?.translations?.[0]?.text) {
      return data[0].translations[0].text;
    }
    throw new Error('Bing response shape invalid');
  }
  throw new Error('Bing translate failed');
}

async function myMemoryTranslateChunk(text, targetLang) {
  const target = MYMEMORY_TARGETS[targetLang] || 'zh-CN';
  const source = /[A-Za-z]/.test(text) ? 'en' : 'auto';
  const url = 'https://api.mymemory.translated.net/get?q=' +
    encodeURIComponent(text) + '&langpair=' + encodeURIComponent(source + '|' + target);
  const response = await withTimeout(
    fetch(url, { headers: { 'Accept': 'application/json' } }),
    12000,
    'MyMemory translate'
  );
  if (!response.ok) throw new Error('MyMemory HTTP ' + response.status);
  const data = await response.json();
  const translated = data?.responseData?.translatedText;
  if (!translated || /^MYMEMORY WARNING/i.test(translated)) {
    throw new Error('MyMemory response invalid');
  }
  return translated;
}

async function translateText(text, targetLang) {
  const normalized = normalizeText(text);
  if (!normalized) return '';
  const key = targetLang + '\n' + normalized;
  const hit = cacheGet(key);
  if (hit !== undefined) return hit;

  let translated = '';
  try {
    translated = await bingTranslateChunk(normalized, targetLang);
  } catch (error) {
    console.warn('[自动网页翻译] Bing 通道失败，尝试兜底通道：', error.message);
    try {
      translated = await myMemoryTranslateChunk(normalized, targetLang);
    } catch (fallbackError) {
      console.warn('[自动网页翻译] 兜底通道也失败：', fallbackError.message);
      return '';
    }
  }
  translated = normalizeText(translated);
  if (translated) cacheSet(key, translated);
  return translated;
}

async function translateOne(text, targetLang) {
  const normalized = normalizeText(text);
  if (!normalized) return '';
  const chunks = splitLongText(normalized);
  if (chunks.length === 1) return translateText(chunks[0], targetLang);
  const results = [];
  for (const chunk of chunks) {
    const result = await translateText(chunk, targetLang);
    if (result) results.push(result);
  }
  return results.join(' ');
}

async function translateBatch(texts, targetLang) {
  const unique = [...new Set(texts.map(normalizeText).filter(Boolean))];
  const results = new Map();
  let cursor = 0;
  const workerCount = Math.min(4, Math.max(1, unique.length));
  async function worker() {
    while (cursor < unique.length) {
      const index = cursor++;
      const text = unique[index];
      try {
        const translated = await translateOne(text, targetLang);
        if (translated) results.set(text, translated);
      } catch (error) {
        console.warn('[自动网页翻译] 翻译失败：', error.message);
      }
    }
  }
  await Promise.all(Array.from({ length: workerCount }, worker));
  return Object.fromEntries(results);
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || typeof message.type !== 'string') return false;

  if (message.type === 'wt:translate') {
    translateBatch(message.texts || [], message.targetLang || 'zh-CN')
      .then((translations) => sendResponse({ ok: true, translations }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }

  if (message.type === 'wt:badge') {
    const tabId = sender.tab?.id;
    if (typeof tabId === 'number') {
      const count = Number(message.count) || 0;
      chrome.action.setBadgeBackgroundColor({ tabId, color: '#2563eb' });
      chrome.action.setBadgeText({ tabId, text: count > 0 ? '译' : '' });
    }
    return false;
  }

  return false;
});
