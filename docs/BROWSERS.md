# 浏览器兼容性

这个扩展是标准 Chrome Manifest V3 扩展。只要是**基于 Chromium 内核、且允许加载本地扩展**的桌面浏览器，理论上都可以使用。

## 已验证 / 推荐

| 浏览器 | 支持情况 | 安装方式 |
| --- | --- | --- |
| Google Chrome | 已验证可用 | 开发者模式加载 |
| Microsoft Edge | 兼容（同为 Chromium） | `edge://extensions/` → 开发者模式 → 加载解压缩的扩展 |
| Brave / Vivaldi / Opera | 兼容（同为 Chromium） | 对应的 `brave://extensions/` 等页面，开发者模式加载 |
| 360 / QQ 浏览器（极速模式） | 多数基于 Chromium，通常可用 | 各自的扩展管理页，开发者模式加载 |

## 夸克浏览器（macOS）

你机器上装的是 **Quark 7.5.5.1087**（macOS 原生版）。夸克基于 Chromium，但**默认关闭扩展加载能力**，需要手动激活：

1. 确认是 PC/macOS 原生版（不是手机 APK 模拟器）。本机已是原生版。
2. 地址栏输入 `quark://extensions` 回车。若打不开或跳首页，说明扩展功能未激活。
3. 若页面没有“开发者模式”开关：进入“关于夸克”，连续点击版本号 7 次，打开隐藏的 **夸克实验室**，开启 **扩展支持** 实验功能。
4. 回到 `quark://extensions`，打开 **开发者模式**。
5. 点 **加载已解压的扩展**，选择本项目解压后的文件夹（根目录下要有 `manifest.json`）。

> 夸克对 `host_permissions: <all_urls>`、`content_scripts` 注入的校验可能比 Chrome 更严格。若加载后不翻译：重启夸克 → 确认扩展开关为开 → 打开普通英文网页（不是 `quark://` 内部页）→ 试一次。仍不行时，建议用 Chrome 或 Edge。

参考：[夸克 PC 版安装 Chrome 扩展说明](https://www.php.cn/faq/2834830.html#1)、[夸克扩展支持的启用步骤](https://m.applejia.net/wz/765461.html)。

## 不支持

| 浏览器 | 原因 |
| --- | --- |
| Safari | 使用WebKit，不支持 Chrome MV3 扩展格式 |
| Firefox | 使用 Manifest V2/V3 的 Firefox 版本，API 与 Chrome 有差异，未适配 |
| 手机浏览器（含夸克 App、Via、Alook 等） | 移动端通常不支持或仅支持有限脚本，不能加载本扩展 |

## 给你的建议

- **最稳**：Chrome / Edge，开发者模式加载本扩展（5 分钟搞定）。
- **夸克可用但折腾**：需要先开“夸克实验室”的扩展支持；能用，但兼容性不如 Chrome。
- **朋友在国内**：如果打不开 Chrome Web Store，可下载本项目的 Release zip，用 Chrome/Edge 手动加载，或改用 Edge 加载项商店上架后的版本。
