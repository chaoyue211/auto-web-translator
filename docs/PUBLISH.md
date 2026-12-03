# 发布到 GitHub 与分享给朋友

## 零、不要用账号密码推送

GitHub 已不支持用账号密码做 Git 操作。请使用 **Personal Access Token（PAT）** 或浏览器授权，不要在任何脚本、remote URL、聊天里保存密码。

如果密码已经发出去，请立刻到 <https://github.com/settings/security> 修改密码，并开启两步验证。

## 一、上传到 GitHub

### 最快：一条命令

先创建 PAT：打开 <https://github.com/settings/tokens/new>，勾选 `repo`，设置 7 天过期，生成后复制。

然后运行：

```bash
cd /Users/chaoyue/Desktop/dsp/auto-web-translator-gui
bash scripts/publish-github.sh
```

脚本会提示输入 token（不回显），自动创建 `chaoyue211/auto-web-translator`、推送 `main`、推送 `v1.0.0` 标签并触发 Release 工作流。token 不会写入 remote 或文件。

### 手动方式

### 1. 在 GitHub 创建空仓库

打开 <https://github.com/new>：

- Repository name：`auto-web-translator`
- 可见性：Public（想公开分享）或 Private
- **不要**勾选 “Add a README file”“Add .gitignore”“Choose a license”，保持空仓库

### 2. 替换仓库占位符

把项目里的 `chaoyue211` 替换成你的 GitHub 用户名（macOS）：

```bash
cd /Users/chaoyue/Desktop/dsp/auto-web-translator-gui
grep -rl 'chaoyue211' . --exclude-dir=.git --exclude-dir=dist | while read -r f; do
  sed -i '' 's/chaoyue211/你的GitHub用户名/g' "$f"
done
```

### 3. 配置 Git 身份（只需一次）

```bash
git config user.name "你的名字"
git config user.email "你的GitHub邮箱"
```

### 4. 提交并推送

```bash
cd /Users/chaoyue/Desktop/dsp/auto-web-translator-gui
git add .
git commit -m "feat: auto web translator v1.0.0"
git remote add origin https://github.com/你的GitHub用户名/auto-web-translator.git
git push -u origin main
```

> 如果 GitHub 要求登录，使用浏览器弹出的授权，或配置 Personal Access Token。不要使用账号密码。

### 5. 打标签，自动生成 Release 压缩包

```bash
git tag v1.0.0
git push origin v1.0.0
```

仓库里的 `.github/workflows/release.yml` 会自动：

1. 执行 `scripts/package.sh`
2. 生成 `auto-web-translator-v1.0.0.zip`
3. 创建 GitHub Release 并附上压缩包

也可以在本地手动打包：

```bash
bash scripts/package.sh
```

产物在 `dist/auto-web-translator-v1.0.0.zip`。

## 二、让朋友“一键安装”

### 先说结论

**GitHub 本身不能给 Chrome 提供真正的一键安装。** Chrome 出于安全限制：

- 不允许网页直接调用 `chrome.webstore.install()` 安装本地扩展；
- macOS 上的正式版 Chrome 不支持从本地 `.crx` 安装；
- 只支持从 Chrome Web Store 安装。

所以有两条路：

### 路线 A：上架 Chrome Web Store（唯一真正一键）

1. 注册 [Chrome Web Store 开发者账号](https://chrome.google.com/webstore/devconsole)，一次性 $5。
2. 运行 `bash scripts/package.sh`，上传 `dist/auto-web-translator-v1.0.0.zip`。
3. 按 `store/LISTING.md` 填名称、说明、截图、权限理由、隐私政策、数据使用问卷。
4. 提交审核（通常 1–3 个工作日，可能更久）。
5. 通过后把商店链接发给朋友，对方点“添加至 Chrome”即可，无需开发者模式。

> 这是最推荐的方式，也是唯一能避免“开发者模式扩展程序”提示的方式。

### 路线 B：GitHub Release + 4 步手动安装（现在就能用）

把这两样发给朋友：

1. Release 下载链接：`https://github.com/你的GitHub用户名/auto-web-translator/releases/latest`
2. 安装说明：`docs/INSTALL.md`

朋友需要：

1. 下载并解压 zip 到固定目录
2. 打开 `chrome://extensions/`
3. 开启“开发者模式”
4. 点“加载已解压的扩展程序”，选择解压后的文件夹

这不是一键，但不需要审核、不需要付费，适合小范围分享。

### 路线 C：Edge 加载项商店（免费，但只覆盖 Edge）

如果朋友用 Edge，可以上架 [Microsoft Edge Add-ons](https://partner.microsoft.com/dashboard/microsoftedge/overview)，开发者注册免费。上架后 Edge 用户可一键安装；Chrome 用户仍需走路线 A 或 B。

## 三、分享文案模板

```text
我做了一个自动网页翻译扩展：打开英文网页会自动在原文下方加中文译文，
可以一键关闭，支持切换语言。

Chrome 商店（一键安装）：<商店链接>
GitHub（源码/说明）：<仓库链接>

还没上架前，也可以按这里的 4 步手动安装：
<docs/INSTALL.md 链接>
```

## 四、常见问题

**Q：能不能直接发 `.crx` 给朋友双击安装？**
不能。Chrome 会拦截非商店来源的 CRX；macOS 正式版 Chrome 尤其严格。

**Q：能不能用 GitHub Pages 做“一键安装”按钮？**
不能直接安装扩展。GitHub Pages 只能放说明页和下载链接，最终仍要商店或开发者模式。

**Q：上架要多少钱？**
Chrome Web Store 一次性 $5 开发者注册费；Edge 免费。

**Q：审核会看什么？**
单一用途、权限最小化、隐私政策、数据使用声明、截图与描述一致。本项目的 `store/LISTING.md` 已按这些项准备好。
