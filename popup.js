/*
 * 自动网页翻译（中文）— 弹窗控制
 */

const DEFAULTS = { autoTranslate: true, targetLang: 'zh-CN' };
const SUPPORTED = /^(https?|file):/i;

const ui = {
  dot: document.getElementById('dot'),
  statusMain: document.getElementById('statusMain'),
  statusSub: document.getElementById('statusSub'),
  autoToggle: document.getElementById('autoToggle'),
  targetLang: document.getElementById('targetLang'),
  translateNow: document.getElementById('translateNow'),
  clearPage: document.getElementById('clearPage'),
  pageCount: document.getElementById('pageCount'),
  permissionState: document.getElementById('permissionState')
};

let tab = null;
let pageStatus = null;
let settings = { ...DEFAULTS };

function targetLabel(value) {
  return ui.targetLang.querySelector(`option[value="${value}"]`)?.textContent || '中文（简体）';
}

function setStatus(kind, main, sub) {
  ui.dot.classList.toggle('on', kind === 'on');
  ui.statusMain.textContent = main;
  ui.statusSub.textContent = sub;
}

function render() {
  const auto = settings.autoTranslate !== false;
  ui.autoToggle.checked = auto;

  if (!tab || !SUPPORTED.test(tab.url || '')) {
    setStatus('off', '当前页面不支持翻译', '请在普通网页上使用（chrome:// 等内部页面无法注入）');
    ui.translateNow.disabled = true;
    ui.clearPage.disabled = true;
    ui.pageCount.textContent = '本页已翻译 0 段';
    return;
  }

  if (!pageStatus) {
    setStatus('off', '刷新页面后即可生效', '插件已安装；当前页面在安装前加载，刷新一次即可自动翻译');
    ui.translateNow.disabled = false;
    ui.clearPage.disabled = true;
    ui.pageCount.textContent = '本页已翻译 0 段';
    return;
  }

  const count = pageStatus.translatedCount || 0;
  ui.pageCount.textContent = `本页已翻译 ${count} 段`;

  if (pageStatus.enabled) {
    if (count > 0) {
      setStatus('on', '自动翻译已开启', `正在将网页内容翻译为${targetLabel(settings.targetLang)}，原文保留对照`);
    } else {
      setStatus('on', '自动翻译运行中', '正在识别网页正文，译文会逐段出现');
    }
  } else if (!auto) {
    setStatus('off', '自动翻译已关闭', '打开新网页时不会自动翻译；可点击下方按钮手动翻译本页');
  } else {
    setStatus('off', '本页尚未翻译', '点击“立即翻译此页”，或刷新页面触发自动翻译');
  }

  ui.translateNow.disabled = pageStatus.enabled && count > 0;
  ui.clearPage.disabled = count === 0;
}

async function refreshStatus() {
  if (!tab || !SUPPORTED.test(tab.url || '')) {
    render();
    return;
  }
  try {
    pageStatus = await chrome.tabs.sendMessage(tab.id, { type: 'wt:status' });
  } catch {
    pageStatus = null;
  }
  render();
}

async function saveSettings(patch) {
  settings = { ...settings, ...patch };
  await chrome.storage.sync.set(patch);
}

async function init() {
  settings = await chrome.storage.sync.get(DEFAULTS);
  ui.targetLang.value = settings.targetLang || 'zh-CN';

  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  tab = tabs[0] || null;
  await refreshStatus();
}

ui.autoToggle.addEventListener('change', async () => {
  const enabled = ui.autoToggle.checked;
  await saveSettings({ autoTranslate: enabled });
  if (tab && SUPPORTED.test(tab.url || '')) {
    try {
      await chrome.tabs.sendMessage(tab.id, { type: 'wt:setEnabled', enabled });
    } catch { /* 页面尚未注入内容脚本 */ }
  }
  setTimeout(refreshStatus, 350);
});

ui.targetLang.addEventListener('change', async () => {
  const targetLang = ui.targetLang.value;
  await saveSettings({ targetLang });
  if (tab && SUPPORTED.test(tab.url || '') && pageStatus?.enabled) {
    try {
      await chrome.tabs.sendMessage(tab.id, { type: 'wt:retranslate' });
    } catch { /* ignore */ }
    setTimeout(refreshStatus, 450);
  } else {
    render();
  }
});

ui.translateNow.addEventListener('click', async () => {
  if (!tab || !SUPPORTED.test(tab.url || '')) return;
  ui.translateNow.disabled = true;
  try {
    await chrome.tabs.sendMessage(tab.id, { type: 'wt:retranslate' });
  } catch {
    setStatus('off', '请在刷新页面后重试', '当前页面还未加载翻译脚本');
    ui.translateNow.disabled = false;
    return;
  }
  setTimeout(refreshStatus, 700);
});

ui.clearPage.addEventListener('click', async () => {
  if (!tab || !SUPPORTED.test(tab.url || '')) return;
  try {
    await chrome.tabs.sendMessage(tab.id, { type: 'wt:setEnabled', enabled: false });
  } catch { /* ignore */ }
  setTimeout(refreshStatus, 300);
});

chrome.tabs.onUpdated.addListener((_tabId, changeInfo) => {
  if (changeInfo.status === 'complete') refreshStatus();
});

init().catch((error) => {
  setStatus('off', '插件初始化失败', error.message || String(error));
  ui.translateNow.disabled = true;
  ui.clearPage.disabled = true;
});
