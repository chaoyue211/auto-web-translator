# 给朋友的安装说明

> 把 Release 下载链接发给朋友即可：https://github.com/chaoyue211/auto-web-translator/releases/latest
>
> Chrome 不允许网页直接“一键安装”本地扩展，所以未上架商店前需要 4 步手动加载；上架 Chrome Web Store 后才是真正的一键安装。

## 你需要

- Chrome 或 Edge 浏览器
- 本项目的 Release 压缩包（`auto-web-translator-v1.0.0.zip`）

## 安装步骤

1. 下载 Release 压缩包并解压到一个**固定目录**（例如 `文稿/auto-web-translator`）。不要放在下载文件夹里随手删掉。
2. 打开 Chrome，地址栏输入 `chrome://extensions/`，回车。
3. 打开右上角 **开发者模式**。
4. 点击 **加载已解压的扩展程序**，选择刚才解压出来的文件夹（里面能看到 `manifest.json`）。
5. 打开任意英文网页。首次安装前已经打开的标签页，需要刷新一次才会翻译。

Edge 用户：打开 `edge://extensions/`，开启“开发人员模式”，点击“加载解压缩的扩展”，选择同一个文件夹。

## 验证

- 浏览器工具栏出现蓝色“译”图标；点开应显示“自动翻译已开启 / 中文（简体）”。
- 打开英文页面，正文下方出现中文译文。
- 点“移除译文”可恢复原页面。

## 常见问题

**Chrome 提示“开发者模式扩展程序”**
未上架商店的正常提示，不影响使用。若开关被关闭，在 `chrome://extensions/` 重新打开即可。

**页面没有翻译**
`chrome://` 页面、扩展页、应用商店不允许注入脚本；PDF 和图片文字也无法读取。普通网页可点弹窗里的“立即翻译此页”。

**移动或删除文件夹后扩展失效**
Chrome 按文件夹路径加载扩展。把文件夹移回原路径，或在 `chrome://extensions/` 移除后重新加载。

## 其他浏览器能用吗

这是一个标准 Chrome MV3 扩展。基于 Chromium 的桌面浏览器（Edge、Brave、Vivaldi、Opera、夸克 PC 版等）理论上都支持，但各家的“开发者模式”入口不同。夸克需要先在“关于夸克”连续点版本号 7 次打开**夸克实验室**，开启**扩展支持**后才能在 `quark://extensions` 加载。

完整兼容性说明见 [docs/BROWSERS.md](BROWSERS.md)。Safari 与 Firefox 不支持本扩展；手机浏览器通常不能加载。

## 上架后的“一键安装”

Chrome Web Store 审核通过后，把商店链接发给朋友，点“添加至 Chrome”即可，不需要开发者模式，也不会出现“开发者模式扩展程序”提示。
