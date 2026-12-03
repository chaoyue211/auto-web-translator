# 自动网页翻译（中文）

一个轻量的 Chrome / Edge Manifest V3 扩展：打开网页后自动把外文正文翻译成简体中文，原文保留对照。默认开启自动翻译，目标语言为中文；可在弹窗里随时关闭或切换语言。

> 这是浏览器扩展，不是 Chrome 官方内置翻译，也不依赖 Google 翻译（国内网络可用）。主通道为 Bing 翻译网页接口，MyMemory 作为兜底。

![扩展弹窗](screenshots/popup.png)

![自动翻译效果](screenshots/new-page.png)

## 功能

- **打开即译**：页面加载后自动扫描标题、正文、列表、表格等文本并追加中文译文。
- **原文对照**：译文显示在原文下方，蓝色左边线 + 浅蓝底，不覆盖原文。
- **动态页面**：通过 `MutationObserver` 处理无限滚动、SPA 路由切换后新出现的内容。
- **开关与语言**：弹窗内可关闭/开启自动翻译，切换简体中文、繁体中文、英语、日语等目标语言。
- **不重复翻译**：纯中文段落、中英混排段落不会反复翻译；`pre/code`、输入框、隐藏元素会跳过。
- **无需 API Key**：使用公开网页接口，安装后即可用。

## 安装

### 方式 A：Chrome 应用商店（推荐，一键安装）

> 上架审核通过后，这里会替换为商店链接。商店安装是 Chrome 唯一真正的“一键安装”方式。

### 方式 B：开发者模式加载（当前可用）

1. 下载本仓库的 Release 压缩包，或直接下载源码 ZIP，解压到固定目录。
2. 打开 Chrome，地址栏输入 `chrome://extensions/`。
3. 打开右上角 **开发者模式**。
4. 点击 **加载已解压的扩展程序**，选择包含 `manifest.json` 的文件夹。
5. 打开任意英文网页；首次安装后已打开的旧标签页需要刷新一次。

Edge 同理：打开 `edge://extensions/`，开启“开发人员模式”，点击“加载解压缩的扩展”。

> Chrome 会提示“开发者模式扩展程序”，这是未上架商店的正常提示。不要删除或移动扩展目录，否则 Chrome 会找不到文件。

## 使用

1. 点击浏览器工具栏的“译”图标，打开控制面板。
2. 确认“自动翻译新网页”为开启状态，目标语言为“中文（简体）”。
3. 新页面会自动翻译；当前页没反应时，点“立即翻译此页”。
4. 想恢复原页面，点“移除译文”。

| 项目 | 默认值 |
| --- | --- |
| 自动翻译新网页 | 开启 |
| 目标语言 | 中文（简体）`zh-CN` |
| 译文样式 | 原文下方、蓝色左边线、浅蓝底 |

## 权限说明

| 权限 | 用途 |
| --- | --- |
| `storage` | 保存“自动翻译”开关与目标语言 |
| `activeTab` | 弹窗读取当前标签页状态、触发本页翻译 |
| `host_permissions: <all_urls>` | 在所有网页注入内容脚本，扫描并追加译文 |

Chrome 安装时会提示“读取和更改您在所有网站上的数据”，这是网页翻译类扩展的正常权限范围。扩展不会读取浏览历史、Cookie 或登录信息。

## 隐私

- 设置只保存在本机 `chrome.storage.sync`。
- 需要翻译的页面文本会发送到 Bing 翻译或 MyMemory 的公开接口；不收集账号、不写入数据库、不出售数据。
- 请勿在含密码、身份证号、商业机密等敏感页面开启自动翻译。

完整说明见 [PRIVACY.md](PRIVACY.md)。

## 工作原理

```text
页面加载
  └─ content.js 扫描候选文本块
       └─ chrome.runtime.sendMessage
            └─ background.js
                 ├─ Bing 翻译（主）
                 └─ MyMemory（兜底）
       └─ 追加 <span class="wt-translation"> 译文
```

- `content.js`：提取叶子级文本块、过滤代码/隐藏元素、防重复、监听 DOM 变化。
- `background.js`：维护 Bing 会话 token、并发请求、LRU 缓存、长文本切分。
- `popup.html/js`：控制面板与当前页状态。
- `content.css`：译文样式。

## 本地开发

```bash
# 1. 克隆
git clone https://github.com/chaoyue211/auto-web-translator.git
cd auto-web-translator

# 2. 语法检查
node --check background.js
node --check content.js
node --check popup.js

# 3. 在 chrome://extensions 加载本目录，修改后点“重新加载”
```

### 打包上架文件

```bash
bash scripts/package.sh
# 产物：dist/auto-web-translator-v1.0.0.zip
```

压缩包只包含运行所需文件，可直接上传 Chrome Web Store 开发者后台。

## 限制

- `chrome://`、扩展页、Chrome 应用商店等内置页面不允许注入脚本，无法翻译。
- PDF 内嵌文字、Canvas 渲染文字、图片中的文字无法读取。
- 翻译质量与速度取决于 Bing / MyMemory 公共接口；接口限流时会自动降级或跳过。
- 不处理登录态、付费墙、跨域 iframe 中的特殊内容。

## 发布与分享

- GitHub 上传、打标签、自动生成 Release：见 [docs/PUBLISH.md](docs/PUBLISH.md)，或运行 `bash scripts/publish-github.sh`（按提示输入 PAT）。
- 给朋友的 4 步安装说明：见 [docs/INSTALL.md](docs/INSTALL.md)。
- Chrome / Edge / 夸克等浏览器兼容性：见 [docs/BROWSERS.md](docs/BROWSERS.md)。
- Chrome Web Store 上架材料：见 [store/LISTING.md](store/LISTING.md)。

## 发布到 Chrome 应用商店

1. 注册 [Chrome Web Store 开发者账号](https://chrome.google.com/webstore/devconsole)（一次性 $5）。
2. 运行 `bash scripts/package.sh`，上传 `dist/auto-web-translator-v1.0.0.zip`。
3. 按 [store/LISTING.md](store/LISTING.md) 填写名称、描述、权限理由、隐私声明。
4. 提交审核；通过后把商店链接替换到本 README 的“方式 A”。

## 目录

```text
.
├── manifest.json
├── background.js
├── content.js
├── content.css
├── popup.html
├── popup.js
├── icons/
├── screenshots/
├── docs/INSTALL.md
├── docs/PUBLISH.md
├── docs/BROWSERS.md
├── store/LISTING.md
├── scripts/package.sh
├── scripts/publish-github.sh
├── README.md
├── PRIVACY.md
├── CHANGELOG.md
└── LICENSE
```

## License

[MIT](LICENSE)
