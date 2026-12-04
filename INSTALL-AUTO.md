# 自动加载 / 启用说明（macOS）

> 先说结论：**macOS 上不存在“下载即自动启用、完全无感”的本地扩展安装**。Chrome 44 起禁止本地 CRX 外部安装；Chrome 137 起品牌版移除 `--load-extension`；CDP 注入的扩展重启即失效。任何声称能在本机静默装本地扩展的方案都不可信。
>
> 你选的是**半自动脚本**方案：脚本自动完成准备与打开页面，但 macOS 辅助功能授权、文件选择框里选目录这两步无法省略。本文件列出各浏览器的真实状态与最小剩余步骤。

## 目标浏览器支持矩阵

| 浏览器 | 本机是否安装 | Manifest 规范 | 本次交付 | 静默安装 | 未安装时是否能交付 |
| --- | --- | --- | --- | --- | --- |
| Google Chrome | 是（158.0.8127.108） | MV3（service_worker） | 半自动脚本 + 已验证可加载 | 否（需企业策略 + 签名 CRX + 管理员） | — |
| Microsoft Edge | 否 | MV3（同 Chrome） | 同 Chrome 的脚本，扩展页地址改为 `edge://extensions/` | 同 Chrome | 提供脚本与策略模板，无法实机验证 |
| Mozilla Firefox | 否 | MV3（Firefox 用 `background.scripts` + `gecko.id`） | `build-firefox.sh` 生成适配清单 | 否（需 policies.json + 签名 XPI + 管理员/MDM） | 已生成 Firefox 包，本机无 Firefox 无法验证 |
| Quark | 是（7.5.5.1087） | 兼容 MV3，但需实验开关 | 脚本列出步骤，标注实验性 | 不支持 | — |
| Brave / Vivaldi / Opera / Chromium | 否 | MV3（同 Chrome） | 脚本自动检测，存在则给出步骤 | 否 | 检测到才处理 |
| Safari | — | WebKit，不支持 MV3 扩展 | **不支持** | — | 不强行实现 |

## 一、半自动安装（当前可用）

```bash
cd /Users/chaoyue/Desktop/dsp/auto-web-translator-gui
bash scripts/install-mac.sh
```

脚本自动做三件事：

1. 把插件复制到稳定目录 `~/.local/share/auto-web-translator/extension`（避免你移动/删除后扩展失效），并校验 manifest。
2. 检测已安装浏览器。
3. 自动打开各浏览器的 `://extensions/` 页面，并打印仍需你做的最小步骤。

### 仍需用户确认的最小步骤（无法省略）

对每个目标浏览器：

1. 打开脚本自动弹出的扩展管理页（Chrome: `chrome://extensions/`，Edge: `edge://extensions/`）。
2. 打开右上角「**开发者模式**」。
3. 点「**加载已解压的扩展程序**」。
4. 在文件选择框按 **Shift+Command+G**，粘贴脚本打印的目录（默认 `~/.local/share/auto-web-translator/extension`），回车。
5. 确认扩展卡片显示「已启用」。

> 为什么不能省：这是 macOS 与 Chrome/Edge 的安全边界，必须有一次人工确认。企业策略静默安装见 `policies/README.md`，但需要管理员权限与已签名 CRX/托管 URL，当前不满足。

### 夸克浏览器的特殊步骤

夸克默认关闭扩展加载能力：

1. 地址栏输入 `quark://extensions`，若打不开或跳首页，说明扩展功能未激活。
2. 进「关于夸克」连续点击版本号 7 次，打开「夸克实验室」。
3. 开启「扩展支持」实验功能。
4. 回到 `quark://extensions`，打开开发者模式，加载同一目录。
5. 夸克对 `<all_urls>` 注入校验更严格，属于**实验性支持**，不保证成功。

参考：[夸克 PC 扩展说明](https://www.php.cn/faq/2834830.html#1)。

## 二、Firefox 包（已生成，未实机验证）

```bash
cd /Users/chaoyue/Desktop/dsp/auto-web-translator-gui
bash build-firefox.sh
```

产物 `build/firefox/`。关键点：

- Firefox MV3 不读 `background.service_worker`，已改为 `background.scripts`（事件页）。
- 已加 `browser_specific_settings.gecko.id` 与 `strict_min_version: 109.0`。
- 源码仍用 `chrome.*` API；Firefox 有兼容层，但**本机未安装 Firefox，未验证**。
- 安装：Firefox → `about:debugging` → 此 Firefox → 加载临时附加组件 → 选 `build/firefox/manifest.json`。

参考：[Firefox MV3 差异说明](https://github.com/nilamadhab47/roastmypr/issues/10)。

## 三、调试用临时注入（重启失效）

```bash
cd /Users/chaoyue/Desktop/dsp/auto-web-translator-gui
bash scripts/cdp-load-unpacked.sh
```

仅对以 `--remote-debugging-port` 启动的浏览器有效，**重启后失效**，不能当持久化安装。

## 四、真正静默安装（需要你具备的条件）

见 `policies/README.md`。摘要：

- Chrome/Edge：`ExtensionInstallForcelist` 或 `ExtensionSettings` 企业策略，需要 **已签名/已上架的 CRX + HTTPS 更新 URL + 系统级策略文件 + sudo**。
- Firefox：`policies.json` + 签名 XPI + 管理员/MDM。
- 当前不满足：只有本地源码与 GitHub Release 的 **zip**（不是 CRX/XPI），且本会话无管理员密码。
- 因此不声称可完全无感知安装。

## 五、安装后自检（逐个浏览器执行）

```bash
cd /Users/chaoyue/Desktop/dsp/auto-web-translator-gui
bash scripts/selfcheck.sh
```

脚本会检查稳定目录中的 manifest，并扫描各浏览器 profile 的配置记录。然后**必须人工确认**：

1. `chrome://extensions/` / `edge://extensions/` / `quark://extensions/` 中扩展卡片显示「已启用」。
2. 卡片上没有「错误」按钮，也没有「已停用」提示。
3. 新开一个英文网页，正文下方出现蓝色左边线的中文译文。
4. 点工具栏「译」图标，显示「自动翻译已开启 / 中文（简体）」。
5. 关闭自动翻译开关 → 译文移除；再开启 → 译文恢复。
6. 完全退出并重启浏览器 → 扩展仍在、仍启用、新页面继续自动翻译。

## 六、改动边界

- `background.js`、`content.js`、`content.css`、`popup.html`、`popup.js`、`manifest.json`（Chrome 版）**未改动**。
- 新增：`scripts/install-mac.sh`、`scripts/selfcheck.sh`、`scripts/cdp-load-unpacked.sh`、`build-firefox.sh`、Firefox 构建产物模板、`policies/README.md`、本文件。
- 原有功能与配置默认值（`autoTranslate=true`、`targetLang=zh-CN`）保持不变。
