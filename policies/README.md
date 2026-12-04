# 企业策略静默安装模板（需管理员权限）

## 重要前提（先读）

1. **macOS 正式版 Chrome / Edge 不接受本地路径的静默安装。**
   - Chrome 44 起 macOS 禁止 `external_extensions.json` 指向本地 `.crx`。
   - Chrome 137 起品牌版移除 `--load-extension`，CDP 注入的扩展重启即失效。
2. **真正静默安装的唯一路径**：`ExtensionInstallForcelist` 策略 + 一个可从 HTTPS URL 下载的 **已签名/已上架 CRX** + 系统级策略文件 + 管理员权限。
   - 本扩展目前只有本地源码与 GitHub Release **zip**（不是 CRX），**不满足静默安装条件**。
   - 要先上架 Chrome Web Store（一次性 $5）拿到扩展 ID，或用 Chrome 开发者后台打包托管 CRX，才能使用下面的模板。
3. 写 `/Library/Managed Preferences/` 需要 `sudo`。本会话无管理员密码，因此**没有替你写入任何策略文件**；以下只是模板。

## Chrome / Edge：ExtensionInstallForcelist

`chrome/com.google.Chrome.plist`（Edge 把 domain 换成 `com.microsoft.Edge`）：

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>ExtensionInstallForcelist</key>
  <array>
    <string>扩展ID;https://clients2.google.com/service/update2/crx</string>
  </array>
</dict>
</plist>
```

安装（你自己执行，需管理员）：

```bash
sudo mkdir -p /Library/Managed\ Preferences
sudo cp chrome/com.google.Chrome.plist /Library/Managed\ Preferences/com.google.Chrome.plist
sudo chmod 644 /Library/Managed\ Preferences/com.google.Chrome.plist
sudo chown root:wheel /Library/Managed\ Preferences/com.google.Chrome.plist
# 完全退出 Chrome 后重新打开；chrome://policy 应显示 ExtensionInstallForcelist 已应用
```

更现代的写法是用 `ExtensionSettings`（可指定 update_url、安装来源与阻止卸载）：

```xml
<key>ExtensionSettings</key>
<dict>
  <key>扩展ID</key>
  <dict>
    <key>installation_mode</key><string>forced_installed</string>
    <key>update_url</key><string>https://clients2.google.com/service/update2/crx</string>
  </dict>
</dict>
```

参考：[Chromium ExtensionSettings 策略定义](https://chromium.googlesource.com/chromium/src/+/82587db58baf602d7eb8ae208f6937401cc320a3/components/policy/resources/templates/policy_definitions/Extensions/ExtensionSettings.yaml)、[macOS 强制策略说明](https://www.volcengine.com/article/1900960)。

## Firefox：策略安装（`ExtensionSettings` / `Extensions`）

Firefox 企业策略用 `policies.json`，放在 Firefox.app 的 `distribution/policies.json`（需管理员写入应用包，或由 MDM 推送）：

```json
{
  "policies": {
    "Extensions": {
      "Install": [
        "https://你的托管地址/auto-web-translator.xpi"
      ]
    }
  }
}
```

注意：Firefox 扩展需要 `.xpi`（签名包），GitHub Release 的 zip 不能直接用；未上架 AMO 的扩展需要开发者签名或企业分发。本机未安装 Firefox，未验证。

## 结论

| 浏览器 | 能否真正静默安装 | 当前是否满足 |
| --- | --- | --- |
| Chrome | 能（企业策略 + 已签名 CRX + 管理员） | 否：缺已签名 CRX，缺管理员 |
| Edge | 能（同 Chrome 策略体系） | 本机未安装；缺已签名 CRX |
| Firefox | 能（policies.json + 签名 XPI + 管理员/MDM） | 本机未安装；缺签名 XPI |
| 夸克 | 无公开企业扩展策略，且需实验功能 | 不支持静默安装 |

因此本次交付采用你选择的**半自动脚本**方案；本目录仅作为「将来要静默安装时」的模板，不代表现在已经能静默安装。
