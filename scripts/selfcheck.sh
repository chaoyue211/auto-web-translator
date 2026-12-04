#!/usr/bin/env bash
# 安装后自检：逐浏览器确认扩展目录存在、配置正确、未见禁用标记。
# 注意：脚本只能读 profile 配置文件；最终以浏览器扩展页显示为准。

set -uo pipefail

DEST_FILE="$HOME/.local/share/auto-web-translator/install-path.txt"
if [ -f "$DEST_FILE" ]; then
  DEST="$(cat "$DEST_FILE")"
else
  DEST="$(cd "$(dirname "$0")/.." && pwd)"
fi

echo "== 扩展目录"
echo "   $DEST"
if [ -f "$DEST/manifest.json" ]; then
  node -e "const m=require(process.argv[1]);console.log('   manifest:',m.name,m.version,'MV'+m.manifest_version);" "$DEST/manifest.json" 2>/dev/null
else
  echo "   [失败] manifest.json 不存在"
fi

echo
echo "== 浏览器 profile 配置检查"
python3 - "$DEST" <<'PY'
import json, os, sys
dest = os.path.realpath(sys.argv[1])
roots = [
    ("Google Chrome", os.path.expanduser("~/Library/Application Support/Google/Chrome")),
    ("Microsoft Edge", os.path.expanduser("~/Library/Application Support/Microsoft Edge")),
    ("Brave", os.path.expanduser("~/Library/Application Support/BraveSoftware/Brave-Browser")),
    ("Vivaldi", os.path.expanduser("~/Library/Application Support/Vivaldi")),
    ("Quark", os.path.expanduser("~/Library/Application Support/Quark")),
]
found_any = False
for name, root in roots:
    if not os.path.isdir(root):
        print(f"   {name}: 未安装或无 profile")
        continue
    hits = []
    for prof in os.listdir(root):
        base = os.path.join(root, prof)
        if not os.path.isdir(base):
            continue
        for fn in ("Secure Preferences", "Preferences"):
            p = os.path.join(base, fn)
            if not os.path.isfile(p):
                continue
            try:
                d = json.load(open(p))
            except Exception:
                continue
            for ext_id, v in (d.get("extensions", {}).get("settings", {}) or {}).items():
                path = v.get("path") or ""
                if path and os.path.realpath(path) == dest:
                    dr = v.get("disable_reasons") or []
                    state = v.get("state")
                    status = "已加载" if not dr else f"被禁用(reasons={dr})"
                    hits.append(f"{prof}/{fn}: id={ext_id[:12]} state={state} {status}")
    if hits:
        found_any = True
        print(f"   {name}: 发现扩展记录")
        for h in hits:
            print("      " + h)
    else:
        print(f"   {name}: 未发现指向该目录的扩展记录（可能未安装，或记录在外部托管中）")
if not found_any:
    print("   [提示] 没有任何 profile 记录指向该目录；请在各浏览器扩展页人工确认。")
PY

echo
echo "== 请在每个目标浏览器里人工确认（脚本无法替代）"
echo "   1) 打开 chrome://extensions/ （Edge: edge://extensions/，夸克: quark://extensions/）"
echo "   2) 找到「自动网页翻译（中文）」卡片"
echo "   3) 确认：开关为开启、无「错误」按钮、无「已停用」提示"
echo "   4) 新开一个英文网页，确认正文下方出现蓝色左边线的中文译文"
echo "   5) 点工具栏「译」图标，确认显示「自动翻译已开启 / 中文（简体）」"
