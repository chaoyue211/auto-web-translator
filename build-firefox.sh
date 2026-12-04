#!/usr/bin/env bash
# 构建 Firefox 版扩展：从 Chrome MV3 清单派生 Firefox MV3 清单。
#
# Firefox MV3 的关键差异（已核实）：
#   - 不读 background.service_worker，需 background.scripts（事件页）
#   - 需要 browser_specific_settings.gecko.id 与 strict_min_version
#   - 不支持 host_permissions? 否：Firefox 支持，但权限模型与 Chrome 略有差异
#   - activeTab 在 Firefox 中可用；storage 可用
#
# 本脚本只改 manifest.json 的适配字段，不改动 content.js / background.js / popup。
# 注意：Chrome 版用 chrome.* API，Firefox 也提供 chrome.* 兼容层；若发现不兼容，
#       需要在源码里改用 browser.* 或引入 webextension-polyfill（本版本未改源码）。
# 因此 Firefox 版属于「已适配清单、待实机验证」，本机未安装 Firefox，无法验证。

set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
OUT="$ROOT/build/firefox"
rm -rf "$OUT"
mkdir -p "$OUT"
cp "$ROOT"/background.js "$ROOT"/content.js "$ROOT"/content.css "$ROOT"/popup.html "$ROOT"/popup.js "$OUT/"
cp -R "$ROOT"/icons "$OUT/"

node - "$ROOT/manifest.json" "$OUT/manifest.json" <<'NODE'
const fs = require('fs');
const [src, dst] = process.argv.slice(2);
const m = JSON.parse(fs.readFileSync(src, 'utf8'));
// Firefox MV3 使用 background.scripts 事件页，而不是 service_worker
delete m.background.service_worker;
m.background = { scripts: ['background.js'] };
// Firefox 要求显式扩展 ID 与最低版本
m.browser_specific_settings = {
  gecko: {
    id: 'auto-web-translator@chaoyue211.github.io',
    strict_min_version: '109.0'
  }
};
// Firefox 对 data_collection_permissions（AMO 新要求）属于提交商店时的外部声明，
// 不在清单里强制；隐私说明见 PRIVACY.md。
fs.writeFileSync(dst, JSON.stringify(m, null, 2) + '\n');
console.log('Firefox manifest written:', dst);
console.log(JSON.stringify(m, null, 2));
NODE

echo
echo "Firefox 版目录：$OUT"
echo "安装方法（本机未安装 Firefox，未实机验证）："
echo "  1) Firefox 地址栏 about:debugging → 此 Firefox → 加载临时附加组件"
echo "  2) 选择 $OUT/manifest.json"
echo "  3) 若报错，先看是否 manifest 字段不被支持；本版本未验证。"
