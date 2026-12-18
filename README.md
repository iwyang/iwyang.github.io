# Bore's Notes

基于 **Hugo Extended** 与 `hugo-theme-stack` 构建的个人博客源码仓库。

- **博客标题**：Bore's Notes（`config/_default/hugo.toml`）
- **站点地址（baseURL）**：https://bore.vip/
- **GitHub Pages 地址**：https://iwyang.github.io/

## 技术栈

- **静态站点生成器**：Hugo Extended
- **主题**：`hugo-theme-stack`（Git 子模块：`https://github.com/iwyang/hugo-theme-stack/`）
- **样式编译**：Dart Sass
- **CI/CD**：GitHub Actions

## 分支与部署说明

- **`develop` 分支**：博客源码分支。推送至此分支后会自动触发 GitHub Actions 工作流。
- **`master` 分支**：静态产物分支。由 `.github/workflows/deploy.yml` 自动构建 `./public` 并推送至 `master` 分支，用于 GitHub Pages 发布。
- **服务器部署**：同一工作流中通过 Rsync（`easingthemes/ssh-deploy`）将 `public/` 同步至远程服务器。
- **Dropbox 备份**：由 `.github/workflows/backup to dropbox.yml` 负责执行。

## 目录结构

仅列出 `develop` 分支根目录中实际存在的目录与常用文件：

```text
.
├── .devcontainer/          # 开发容器配置
├── .github/                # Dependabot 与 GitHub Actions 工作流
│   ├── dependabot.yml
│   └── workflows/
│       ├── backup to dropbox.yml
│       └── deploy.yml
├── archetypes/             # 文章模板
├── assets/                 # 需编译的静态资源
├── config/_default/        # Hugo 站点配置（含 hugo.toml）
├── content/                # 博客文章与页面内容
├── layouts/                # 自定义模板覆盖
├── static/                 # 原样复制的静态文件
├── themes/                 # 主题目录（hugo-theme-stack 子模块）
├── vps-backup/             # VPS 备份相关文件
├── .gitignore
├── .gitmodules
├── .hugo_build.lock
├── .processed_notes.log
├── deploy.sh               # 部署脚本
├── pull.sh                 # 拉取脚本
├── update_static.sh        # 静态资源更新脚本
├── win11同步读书笔记.bat    # Windows 读书笔记同步脚本
├── 新建文章.sh              # 新建文章脚本
├── 新建说说.sh              # 新建说说脚本
├── 更新主题.sh              # 更新主题子模块脚本
└── 预览.sh                  # 本地预览脚本
```

## 本地开发与预览

### 环境要求

- **Hugo Extended**
- **Dart Sass**

> **Windows 提示**：在 Windows 下配置 Dart Sass 可参考站内文章 `aa22a796`。

### 克隆仓库

克隆时请同时初始化主题子模块：

```bash
git clone --recursive https://github.com/iwyang/iwyang.github.io.git
cd iwyang.github.io
git checkout develop
```

如果已经克隆了主仓库，可手动初始化并更新子模块：

```bash
git submodule update --init --recursive
```

### 常用命令

```bash
# 本地开发预览
hugo server

# 生产构建（清理无用缓存、压缩产物、包含未来日期文章）
hugo --gc --minify --buildFuture
```

## CI/CD 亮点（`.github/workflows/deploy.yml`）

- **最新 Hugo Extended**：使用 `peaceiris/actions-hugo@v3`，配置 `hugo-version: 'latest'` 与 `extended: true`。
- **直装 Dart Sass**：从 GitHub Release 直接下载最新 `dart-sass-*-linux-x64.tar.gz` 压缩包并解压至 `$HOME/.local/dart-sass`，加入 `GITHUB_PATH`。
- **保留 Git 历史的部分克隆**：checkout 配置 `submodules: true`、`fetch-depth: 0`、`filter: blob:none`，在减少下载体积的同时完整保留 `enableGitInfo = true` 所需的提交信息。
- **配置感知缓存**：使用 `actions/cache@v4` 缓存 `~/.cache/hugo_cache` 和 `resources`，缓存键包含 `go.sum` 与 `config/_default/**`（`${{ runner.os }}-hugo-${{ hashFiles('go.sum', 'config/_default/**') }}`）。
- **并发与时区控制**：设置 `TZ: Asia/Shanghai`，启用 `concurrency`（`cancel-in-progress: true`）避免连续推送导致冲突，构建命令带 `--buildFuture` 确保刚发布的文章立即渲染。
