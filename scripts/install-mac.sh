#!/usr/bin/env bash
# 自动网页翻译（中文）— macOS 半自动安装器
#
# 重要事实（不要跳过）：
#   - macOS 正式版 Chrome / Edge 不允许从本地目录静默安装扩展。
#   - Chrome 137+ 已移除品牌版的 --load-extension；CDP 注入的扩展重启即失效。
#   - 真正静默安装只有「企业策略 + 已签名 CRX + 管理员权限」一条路，见 policies/。
# 因此本脚本只做到「自动准备 + 自动打开各浏览器的扩展管理页 + 打印最小剩余步骤」。
# 它不会声称、也无法做到完全无感知安装。

set -euo pipefail

SRC="$(cd "$(dirname "$0")/.." && pwd)"
DEST="${AWT_INSTALL_DIR:-$HOME/.local/share/auto-web-translator/extension}"
MARKER="$HOME/.local/share/auto-web-translator/install-path.txt"

echo "== 1/3 准备稳定的安装目录"
mkdir -p "$(dirname "$DEST")"
rm -rf "$DEST"
mkdir -p "$DEST"
# 只复制运行所需文件，避免把 docs/policies/源码备份一起塞进扩展目录
cp "$SRC/manifest.json" "$SRC/background.js" "$SRC/content.js" "$SRC/content.css" \
   "$SRC/popup.html" "$SRC/popup.js" "$DEST/"
cp -R "$SRC/icons" "$DEST/"
printf '%s\n' "$DEST" > "$MARKER"
echo "   扩展目录：$DEST"
if [ ! -f "$DEST/manifest.json" ]; then
  echo "   错误：manifest.json 不存在，终止。" >&2
  exit 1
fi
node -e "const m=require(process.argv[1]);if(m.manifest_version!==3)throw Error('需要 MV3');console.log('   manifest OK:',m.name,m.version)" "$DEST/manifest.json"

echo
echo "== 2/3 检测已安装浏览器"
FOUND=""
for spec in \
  "Google Chrome|chrome" \
  "Microsoft Edge|edge" \
  "Brave Browser|brave" \
  "Vivaldi|vivaldi" \
  "Opera|opera" \
  "Chromium|chrome" \
  "Quark|quark"; do
  app="${spec%%|*}"; scheme="${spec##*|}"
  if [ -d "/Applications/$app.app" ]; then
    ver="$(/usr/libexec/PlistBuddy -c 'Print CFBundleShortVersionString' "/Applications/$app.app/Contents/Info.plist" 2>/dev/null || echo '?')"
    echo "   - $app $ver"
    FOUND="$FOUND$app|$scheme\n"
  fi
done

if [ -z "$FOUND" ]; then
  echo "   未检测到目标浏览器。"
fi

echo
echo "== 3/3 打开各浏览器的扩展管理页，并列出仍需你确认的最小步骤"
printf '%b' "$FOUND" | while IFS='|' read -r app scheme; do
  [ -z "$app" ] && continue
  echo
  echo "--- $app ---"
  if [ "$app" = "Quark" ]; then
    echo "   夸克：先确认 quark://extensions 能打开。若打不开，进「关于夸克」连续点版本号 7 次，"
    echo "   开启「夸克实验室 → 扩展支持」，再回到 quark://extensions 开开发者模式。"
    echo "   当前版本对 host_permissions:<all_urls> 校验可能更严格，属于实验性支持，不保证成功。"
  fi
  echo "   手动最小步骤（无法省略）："
  echo "     1) 在打开的页面右上角打开「开发者模式」"
  echo "     2) 点「加载已解压的扩展程序」"
  echo "     3) 在文件选择框按 Shift+Command+G，粘贴目录后回车："
  echo "        $DEST"
  open -a "$app" "$scheme://extensions/" 2>/dev/null || echo "   无法自动打开 $scheme://extensions/，请手动输入该地址"
done

cat <<'EOF'

说明：
- 上述「开发者模式 + 加载目录」是 macOS 无法绕过的用户确认步骤，不是脚本缺陷。
- 若你已有企业托管环境与已签名 CRX，可改用 policies/ 下的策略模板实现真正静默安装（需 sudo）。
- 安装后请运行：bash scripts/selfcheck.sh
EOF
