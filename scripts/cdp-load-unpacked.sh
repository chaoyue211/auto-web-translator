#!/usr/bin/env bash
# 可选：用 CDP Extensions.loadUnpacked 把扩展临时注入一个正在调试运行的 Chrome。
#
# 限制（必须知道）：
#   - 只在浏览器本次运行期间有效，重启后会被 Chrome 卸载。
#   - 需要浏览器以 --remote-debugging-port 启动，且扩展目录保持不动。
#   - 这不是持久化安装，不能替代 install-mac.sh 或企业策略。
#
# 用法：bash scripts/cdp-load-unpacked.sh [调试端口]
#   端口省略时读取 ~/.local/share/ego-lite-linux/profile/DevToolsActivePort

set -euo pipefail
DEST_FILE="$HOME/.local/share/auto-web-translator/install-path.txt"
DEST="$( [ -f "$DEST_FILE" ] && cat "$DEST_FILE" || cd "$(dirname "$0")/.." && pwd )"
PORT="${1:-}"
if [ -z "$PORT" ]; then
  PORT="$(head -1 "$HOME/.local/share/ego-lite-linux/profile/DevToolsActivePort" 2>/dev/null || true)"
fi
if [ -z "$PORT" ]; then echo "未找到调试端口，请显式传入。" >&2; exit 1; fi

echo "目标目录：$DEST"
echo "CDP 端口：$PORT"
echo "注意：此方式重启浏览器后失效。"

PORT="$PORT" DEST="$DEST" node - <<'NODE'
const http = require('http');
const port = process.env.PORT;
const path = process.env.DEST;
const getJSON = url => new Promise((res, rej) => http.get(url, r => {
  let d=''; r.on('data', c => d += c); r.on('end', () => { try { res(JSON.parse(d)); } catch(e) { rej(e); } });
}).on('error', rej));
(async () => {
  const v = await getJSON(`http://127.0.0.1:${port}/json/version`);
  const ws = new WebSocket(v.webSocketDebuggerUrl);
  let id = 1;
  const pending = new Map();
  ws.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
  const send = (method, params={}) => new Promise(resolve => { const mid=id++; pending.set(mid, resolve); ws.send(JSON.stringify({id:mid, method, params})); });
  await new Promise(r => ws.onopen = r);
  try {
    const r = await send('Extensions.loadUnpacked', { path });
    console.log('已注入，扩展 ID:', r.result?.id || '(未返回)');
    console.log('提示：Chrome 可能把它标为「未打包扩展程序」并在重启后移除。');
  } catch (e) {
    console.error('注入失败：', e.message || e);
    process.exitCode = 1;
  }
  ws.close();
})();
NODE
