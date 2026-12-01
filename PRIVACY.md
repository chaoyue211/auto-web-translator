# 隐私政策 / Privacy Policy

生效日期：2026-12-01

## 中文

「自动网页翻译（中文）」（以下简称“本扩展”）是一个浏览器扩展，用于把网页中的外文正文翻译成中文。

### 本扩展处理哪些数据

1. **页面文本**：为实现翻译，本扩展会读取当前页面中需要翻译的文本，并发送到第三方翻译服务。
2. **设置**：自动翻译开关、目标语言保存在浏览器的 `chrome.storage.sync` 中，仅存储在本机浏览器账号下。
3. **不收集**：本扩展不收集姓名、邮箱、账号密码、浏览历史、Cookie、精确位置、设备标识符，也不使用分析或广告 SDK。

### 第三方翻译服务

页面文本会发送到以下服务之一进行翻译：

- Bing 翻译：`https://cn.bing.com/translator`
- MyMemory：`https://api.mymemory.translated.net/`

这些服务会按照其各自的隐私政策处理请求。请不要在包含密码、身份证号、银行卡号、商业机密等敏感信息的页面上开启自动翻译。

### 数据存储与共享

- 本扩展不建立用户账号，不把页面内容写入本地数据库，不出售、不出租、不向广告商共享数据。
- 翻译请求只包含待翻译的文本和目标语言，不包含浏览历史或身份信息。

### 权限用途

- `storage`：保存开关与目标语言。
- `activeTab`：读取当前标签页状态并触发本页翻译。
- `host_permissions: <all_urls>`：在所有网页注入内容脚本，才能翻译任意网站。

### 联系方式

如有隐私问题，请在项目的 GitHub Issues 中提出：

`https://github.com/<your-name>/auto-web-translator/issues`

---

## English

Effective date: 2026-12-01

“Auto Web Translator (Chinese)” is a browser extension that translates foreign-language web page content into Chinese.

### Data processed

1. **Page text** — To provide translations, the extension reads text on the current page and sends it to a third-party translation service.
2. **Settings** — The auto-translate toggle and target language are stored in `chrome.storage.sync` on your browser profile.
3. **Not collected** — The extension does not collect names, email addresses, credentials, browsing history, cookies, precise location, or device identifiers. It contains no analytics or advertising SDK.

### Third-party services

Page text may be sent to:

- Bing Translator: `https://cn.bing.com/translator`
- MyMemory: `https://api.mymemory.translated.net/`

These services process requests under their own privacy policies. Do not enable auto-translation on pages containing passwords, government IDs, financial data, or trade secrets.

### Storage and sharing

The extension has no user accounts, does not persist page content in a local database, and does not sell, rent, or share data with advertisers. Translation requests contain only the text to translate and the target language.

### Permissions

- `storage` — save the toggle and target language.
- `activeTab` — read the current tab's state and trigger translation.
- `host_permissions: <all_urls>` — inject the content script on any website.

### Contact

Please open an issue at:

`https://github.com/<your-name>/auto-web-translator/issues`
