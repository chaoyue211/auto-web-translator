/*
 * 自动网页翻译（中文）— 内容脚本
 *
 * 策略：
 *   - 自动识别段落式正文（p/li/标题/表格单元格等），逐段追加中文译文；
 *   - 保留原文，译文用蓝色左边线区分；
 *   - MutationObserver 处理无限滚动、SPA 路由等后加载内容；
 *   - 默认开启自动翻译，目标语言默认简体中文。
 */

(() => {
  const DEFAULTS = { autoTranslate: true, targetLang: 'zh-CN' };
  const CANDIDATE_SELECTOR = [
    'p', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
    'blockquote', 'figcaption', 'td', 'th', 'dd', 'dt',
    'summary', '[role="heading"]', '[role="paragraph"]'
  ].join(',');
  const SKIP_ANCESTOR_SELECTOR = [
    'pre', 'code', 'kbd', 'samp', 'script', 'style', 'noscript',
    'textarea', 'input', 'select', 'option', 'button',
    '[contenteditable="true"]', '[contenteditable=""]',
    '.wt-translation', '[data-wt-translation]', '[aria-hidden="true"]'
  ].join(',');

  const state = {
    settings: { ...DEFAULTS },
    enabled: false,
    translatedCount: 0,
    pending: new Set(),
    observer: null,
    scanTimer: null,
    lastHref: location.href,
    initialized: false,
    translating: false
  };

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  function normalizeText(text) {
    return String(text || '').replace(/\s+/g, ' ').trim();
  }

  function isMostlyChinese(text) {
    const compact = text.replace(/\s+/g, '');
    if (!compact) return false;
    const cjk = (compact.match(/[\u3400-\u9fff]/g) || []).length;
    // 中英混排但已有成句中文时也跳过，避免把中文再“翻译”一遍。
    if (cjk >= 12 && cjk / compact.length > 0.18) return true;
    return cjk / compact.length > 0.35;
  }

  function shouldTranslate(text) {
    const target = state.settings.targetLang || 'zh-CN';
    if (text.length < 2 || text.length > 3000) return false;
    const letters = (text.match(/[A-Za-z\u00c0-\u024f\u0370-\u03ff\u0400-\u04ff\u3040-\u30ff\uac00-\ud7af]/g) || []).length;
    if (letters < 2) return false;
    if (target.startsWith('zh') && isMostlyChinese(text)) return false;
    if (target === 'en') {
      const compact = text.replace(/\s+/g, '');
      if (compact && letters / compact.length > 0.75) return false;
    }
    if (/^[\d\s\p{P}\p{S}]+$/u.test(text)) return false;
    if ((text.match(/https?:\/\//g) || []).length > 2) return false;
    return true;
  }

  function isEligibleElement(element) {
    if (!(element instanceof HTMLElement)) return false;
    if (!element.isConnected) return false;
    if (element.hasAttribute('data-wt-translated')) return false;
    if (element.hasAttribute('data-wt-pending')) return false;
    if (state.pending.has(element)) return false;
    if (element.closest(SKIP_ANCESTOR_SELECTOR)) return false;
    if (element.querySelector('.wt-translation')) return false;
    // 只翻译叶子级文本块，避免同一段文字被父容器重复翻译。
    if (element.querySelector(CANDIDATE_SELECTOR)) return false;
    const style = getComputedStyle(element);
    if (style.display === 'none' || style.visibility === 'hidden') return false;
    if (element.getClientRects().length === 0) return false;
    return shouldTranslate(normalizeText(element.innerText));
  }

  function collectCandidates(root = document.body) {
    if (!root) return [];
    const candidates = [];
    const seen = new Set();
    const elements = root.querySelectorAll(CANDIDATE_SELECTOR);
    for (const element of elements) {
      if (seen.has(element)) continue;
      if (!isEligibleElement(element)) continue;
      seen.add(element);
      candidates.push({ element, text: normalizeText(element.innerText) });
    }
    return candidates;
  }

  function appendTranslation(element, translatedText) {
    if (!element.isConnected) return;
    if (element.querySelector('.wt-translation')) return;
    const target = state.settings.targetLang || 'zh-CN';
    const span = document.createElement('span');
    span.className = 'wt-translation';
    span.setAttribute('data-wt-translation', '1');
    span.setAttribute('lang', target);
    span.textContent = translatedText;
    element.appendChild(span);
    element.setAttribute('data-wt-translated', '1');
    element.removeAttribute('data-wt-pending');
    state.translatedCount++;
  }

  function clearTranslations() {
    document.querySelectorAll('.wt-translation').forEach((node) => node.remove());
    document.querySelectorAll('[data-wt-translated]').forEach((node) => {
      node.removeAttribute('data-wt-translated');
      node.removeAttribute('data-wt-pending');
    });
    state.pending.clear();
    state.translatedCount = 0;
    reportBadge();
  }

  function reportBadge() {
    try {
      chrome.runtime.sendMessage({ type: 'wt:badge', count: state.translatedCount }).catch(() => {});
    } catch {
      /* 扩展被更新或卸载时忽略 */
    }
  }

  async function requestTranslations(texts) {
    const response = await chrome.runtime.sendMessage({
      type: 'wt:translate',
      texts,
      targetLang: state.settings.targetLang || 'zh-CN'
    });
    if (!response || !response.ok) {
      throw new Error(response?.error || '翻译服务未返回结果');
    }
    return response.translations || {};
  }

  async function scanPage() {
    if (!state.enabled || state.translating) return;
    state.translating = true;
    try {
      const candidates = collectCandidates();
      if (!candidates.length) return;

      const groups = new Map();
      for (const candidate of candidates) {
        if (!groups.has(candidate.text)) groups.set(candidate.text, []);
        groups.get(candidate.text).push(candidate.element);
      }
      const texts = [...groups.keys()];
      for (const text of texts) {
        for (const element of groups.get(text)) {
          element.setAttribute('data-wt-pending', '1');
          state.pending.add(element);
        }
      }

      const BATCH_SIZE = 8;
      for (let i = 0; i < texts.length; i += BATCH_SIZE) {
        if (!state.enabled) break;
        const batch = texts.slice(i, i + BATCH_SIZE);
        let translations = {};
        try {
          translations = await requestTranslations(batch);
        } catch (error) {
          console.warn('[自动网页翻译] 请求失败：', error.message);
        }
        for (const text of batch) {
          const translated = normalizeText(translations[text]);
          for (const element of groups.get(text) || []) {
            if (!element.isConnected) continue;
            element.removeAttribute('data-wt-pending');
            state.pending.delete(element);
            if (translated && state.enabled) appendTranslation(element, translated);
          }
        }
        reportBadge();
        await sleep(120);
      }
    } finally {
      for (const element of state.pending) element.removeAttribute('data-wt-pending');
      state.pending.clear();
      state.translating = false;
    }
  }

  function scheduleScan(delay = 500) {
    if (!state.enabled) return;
    clearTimeout(state.scanTimer);
    state.scanTimer = setTimeout(() => scanPage(), delay);
  }

  function enable() {
    state.enabled = true;
    scheduleScan(180);
  }

  function disable() {
    state.enabled = false;
    clearTimeout(state.scanTimer);
    clearTranslations();
  }

  function installObserver() {
    if (state.observer || !document.documentElement) return;
    state.observer = new MutationObserver((mutations) => {
      if (!state.enabled) return;
      if (location.href !== state.lastHref) {
        state.lastHref = location.href;
        scheduleScan(300);
        return;
      }
      const meaningful = mutations.some((mutation) => {
        if (mutation.type === 'characterData') return true;
        return [...mutation.addedNodes].some((node) => {
          if (node.nodeType !== Node.ELEMENT_NODE) return false;
          return !node.classList?.contains('wt-translation');
        });
      });
      if (meaningful) scheduleScan(700);
    });
    state.observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
      characterData: false
    });
  }

  async function init() {
    if (state.initialized) return;
    state.initialized = true;
    try {
      state.settings = await chrome.storage.sync.get(DEFAULTS);
    } catch {
      state.settings = { ...DEFAULTS };
    }
    installObserver();
    if (state.settings.autoTranslate) {
      enable();
    } else {
      reportBadge();
    }
  }

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (!message || typeof message.type !== 'string') return false;

    if (message.type === 'wt:status') {
      sendResponse({
        ok: true,
        enabled: state.enabled,
        autoTranslate: state.settings.autoTranslate,
        targetLang: state.settings.targetLang,
        translatedCount: state.translatedCount,
        pageLang: document.documentElement.lang || '',
        url: location.href
      });
      return false;
    }

    if (message.type === 'wt:setEnabled') {
      if (message.enabled) enable();
      else disable();
      sendResponse({ ok: true, enabled: state.enabled });
      return false;
    }

    if (message.type === 'wt:retranslate') {
      clearTranslations();
      enable();
      sendResponse({ ok: true });
      return false;
    }

    return false;
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'sync') return;
    const previousTarget = state.settings.targetLang;
    if (changes.autoTranslate) state.settings.autoTranslate = changes.autoTranslate.newValue !== false;
    if (changes.targetLang) state.settings.targetLang = changes.targetLang.newValue || 'zh-CN';
    if (changes.autoTranslate && !state.settings.autoTranslate) {
      disable();
    } else if (changes.autoTranslate && state.settings.autoTranslate) {
      enable();
    }
    if (changes.targetLang && previousTarget !== state.settings.targetLang && state.enabled) {
      clearTranslations();
      enable();
    }
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
