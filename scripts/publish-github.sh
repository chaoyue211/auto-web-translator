#!/usr/bin/env bash
set -euo pipefail

# 一键发布到 GitHub。
#
# 用法（不要带注释、不要分多行粘贴）：
#   bash scripts/publish-github.sh
# 运行后直接在“Token: ”后面粘贴 token 并回车。
#
# 也支持：
#   GH_TOKEN=github_pat_xxx bash scripts/publish-github.sh

cd "$(dirname "$0")/.."

OWNER="${GH_OWNER:-chaoyue211}"
REPO="${GH_REPO:-auto-web-translator}"
TOKEN="${GH_TOKEN:-}"

if [[ -z "$TOKEN" ]]; then
  printf 'Token: '
  # 从终端读一行；粘贴后回车即可，输入不会显示在屏幕上
  IFS= read -r TOKEN || true
  printf '\n'
fi

# 清理粘贴带来的空格、回车、引号
TOKEN="${TOKEN//[$'\r\n \t']/}"
TOKEN="${TOKEN%\"}"; TOKEN="${TOKEN#\"}"
TOKEN="${TOKEN%\'}"; TOKEN="${TOKEN#\'}"

if [[ -z "$TOKEN" ]]; then
  cat >&2 <<'MSG'

没有读到 token。

正确做法：
  1. 先复制 token（github_pat_... 或 ghp_... 开头）
  2. 运行：bash scripts/publish-github.sh
  3. 看到 "Token: " 后再粘贴，按回车

不要把 token 直接粘在 shell 提示符后面直接回车，那样会被当成命令执行。
MSG
  exit 1
fi

TOKEN_LEN="${#TOKEN}"
echo "→ 校验 token，长度$TOKEN_LEN"
HTTP_CODE="$(curl -sS -o /tmp/gh-publish-user.json -w '%{http_code}' \
  -H 'Accept: application/vnd.github+json' \
  -H "Authorization: Bearer $TOKEN" \
  -H 'X-GitHub-Api-Version: 2022-11-28' \
  https://api.github.com/user)"

if [[ "$HTTP_CODE" != "200" ]]; then
  echo "  token 校验失败，HTTP 状态码：$HTTP_CODE" >&2
  cat /tmp/gh-publish-user.json >&2; echo >&2
  echo "  401 = token 无效/过期/复制不全；403 = 被限流或权限不足" >&2
  exit 1
fi
echo "  已登录：$(sed -n 's/.*"login": *"\([^"]*\)".*/\1/p' /tmp/gh-publish-user.json | head -1)"

echo "→ 检查/创建仓库 $OWNER/$REPO"
HTTP_CODE="$(curl -sS -o /tmp/gh-publish-repo.json -w '%{http_code}' \
  -X POST "https://api.github.com/repos/$OWNER/$REPO" \
  -H 'Accept: application/vnd.github+json' \
  -H "Authorization: Bearer $TOKEN" \
  -H 'X-GitHub-Api-Version: 2022-11-28' \
  -d "{\"name\":\"$REPO\",\"private\":false,\"description\":\"打开网页自动把外文正文翻译成中文，原文保留对照。\"}")"

case "$HTTP_CODE" in
  201) echo "  已创建仓库" ;;
  422) echo "  仓库已存在，继续" ;;
  401) echo "  token 无效，HTTP 401" >&2; cat /tmp/gh-publish-repo.json >&2; exit 1 ;;
  *)   echo "  创建仓库失败，HTTP 状态码：$HTTP_CODE" >&2; cat /tmp/gh-publish-repo.json >&2; echo >&2; exit 1 ;;
esac

git remote remove origin 2>/dev/null || true
git remote add origin "https://github.com/$OWNER/$REPO.git"

ASKPASS="$(mktemp)"
trap 'rm -f "$ASKPASS" /tmp/gh-publish-user.json /tmp/gh-publish-repo.json' EXIT
cat > "$ASKPASS" <<'SH'
#!/usr/bin/env bash
case "$1" in
  Username*) printf '%s\n' "$GH_USER" ;;
  Password*) printf '%s\n' "$GH_TOKEN" ;;
esac
SH
chmod 700 "$ASKPASS"

echo "→ 推送 main"
env GIT_ASKPASS="$ASKPASS" GH_USER="$OWNER" GH_TOKEN="$TOKEN" GIT_TERMINAL_PROMPT=0 \
  git -c credential.helper= push -u origin main

if ! git rev-parse v1.0.0 >/dev/null 2>&1; then
  git tag v1.0.0
fi

echo "→ 推送 tag v1.0.0（触发自动打包 Release）"
env GIT_ASKPASS="$ASKPASS" GH_USER="$OWNER" GH_TOKEN="$TOKEN" GIT_TERMINAL_PROMPT=0 \
  git -c credential.helper= push origin v1.0.0

echo
echo "完成："
echo "  仓库：  https://github.com/$OWNER/$REPO"
echo "  Release：https://github.com/$OWNER/$REPO/releases"
echo "  Actions：https://github.com/$OWNER/$REPO/actions"
