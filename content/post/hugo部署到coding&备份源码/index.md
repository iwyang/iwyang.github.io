---
title: "Hugo 部署到 GitHub Pages 与源码备份"
description: "记录 Hugo 本地预览、GitHub Pages 自动部署、GitHub 源码备份和换机还原，并附现有 Dropbox 备份方式。"
categories:
  - 技术
tags:
  - hugo
slug: aa22a796
date: 2020-05-13 01:42:25
cover: false
lastmod: 2026-12-20T02:32:02+08:00
---

这篇记录分两件事：**把 Hugo 站点部署到 GitHub Pages**，以及**在 GitHub 保存源码，方便换电脑后恢复写作**。源码和生成后的网页不是一回事：文章、配置和主题依赖是源码，Hugo 生成的 `public/` 是可以重建的产物。

## 本地操作

### 安装GIt

本地需要安装 [Git](https://git-scm.com/) ，安装过程略。安装完git后还要配置环境变量：
右键我的电脑 --> 属性，然后点击高级系统设置 --> 环境变量 --> 选择用户变量或系统变量中的Path,点击编辑；找到Git安装目录,添加以下地址:

```bash
D:\Program Files\Git\bin
D:\Program Files\Git\mingw64\libexec\git-core
D:\Program Files\Git\mingw64\bin
```

### 配置SSH 公钥

Windows 上安装 [Git for Windows](https://git-for-windows.github.io/) 之后在开始菜单里打开 Git Bash 输入：

```bash
git config --global user.name "你的用户名"
git config --global user.email "你的电子邮箱"
```

```bash
cd ~
mkdir .ssh
cd .ssh
ssh-keygen -t rsa
```

在系统当前用户文件夹下生成了私钥 `id_rsa` 和公钥 `id_rsa.pub`。

### 初始化 Hugo

#### 安装hugo

windows10下安装hugo，可以参照Hugo官方手册的方法，这里讲一个相对简单稳定的方法。

1.下载hugo程序压缩包：前往https://github.com/gohugoio/hugo/releases下载和自己系统版本相符合的hugo程序压缩包。(建议下载hugo_extended版本)

2.解压到某个文件夹中（路径不要有中文，而且自己要记得文件夹的路径），最好是不常改动的文件夹下边，以防文件被误删或者丢失。

3.添加hugo到系统环境变量PATH中

+ 找到“系统环境变量”的设置位置，在开始菜单的搜索栏搜索环境变量
+ 添加用户环境变量，依此：点击环境变量，找到用户变量中的path，点击编辑，然后点击新建，在使用浏览按钮选中文件夹，即可使用hugo。（选中到hugo.exe所在的文件夹即可，不需要选中hugo.exe，貌似添加完系统变量，要重启电脑才能在Git Bash里运行hugo）
+ 接下来，为了万无一失，还是要检查一下hugo是否安装完成。以管理员方式打开cmd命令窗口，然后输入以下指令：

```bash
hugo version
```

如果得到如下响应，（即显示版本信息），说明安装成功，接下来就可以玩转hugo了。

```bash
Hugo Static Site Generator v0.70.0/extended windows/amd64 BuildDate: unknown
```

#### 安装并配置 Dart Sass

本教程用于解决在 Windows 系统下使用 Hugo（如 `hugo-theme-stack` 主题）构建网站时，因缺少 Dart Sass 导致的 `TOCSS-DART: failed to transform ... You need to install Dart Sass` 报错问题。

##### 第一步：下载 Dart Sass 压缩包

1. 打开 Dart Sass 的 GitHub 官方发布页面：
   [https://github.com/sass/dart-sass/releases](https://github.com/sass/dart-sass/releases)
2. 在页面最上方的最新版本（标记为 **Latest**）下方，展开 **Assets** 列表。
3. 找到适用于 Windows 64 位系统的压缩包并点击下载，文件名格式通常为：
   ```text
   dart-sass-x.xx.x-windows-x64.zip
   ```
   > **提示**：如果你的电脑是 ARM64 架构，请选择 `windows-arm64.zip`。

##### 第二步：解压到固定目录

1. 下载完成后，右键解压该 `.zip` 压缩包。
2. 将解压出来的 `dart-sass` 文件夹移动到一个**不会轻易删除或移动的固定目录**，且路径中**不要包含中文或空格**。例如：
   ```text
   C:\dart-sass
   ```
   或
   ```text
   D:\Tools\dart-sass
   ```
3. 打开该文件夹，确认里面直接包含 `sass.bat` 文件（如果多套了一层 `dart-sass` 文件夹，请以包含 `sass.bat` 的那一层路径为准）。

##### 第三步：配置 Windows 环境变量

为了让系统在任何终端窗口都能识别 `sass` 命令，需要将其目录添加到 `Path` 环境变量中：

1. 按下键盘上的 `Win` 键，直接输入 **环境变量**。
2. 点击搜索结果中的 **“编辑系统环境变量”**，打开“系统属性”窗口。
3. 点击右下角的 **“环境变量(N)...”** 按钮。
4. 在下方的 **“系统变量”**（或上方的“用户变量”）列表中，找到并选中 **`Path`**，然后点击 **“编辑(I)...”**。
5. 在弹出的编辑窗口中，点击右侧的 **“新建(N)”**。
6. 粘贴你刚才存放 `sass.bat` 的完整路径（例如 `C:\dart-sass`）。
7. 依次点击所有窗口的 **“确定”** 按钮保存配置。

##### 第四步：验证安装是否成功

1. **关闭当前所有已打开的终端窗口**（如 PowerShell、CMD、VS Code 内置终端等），然后**重新打开**一个新的终端（环境变量修改后必须重启终端才会生效）。
2. 在终端中输入以下命令并回车：
   ```powershell
   sass --version
   ```
3. **验证标准**：如果终端正常输出了版本号（例如 `1.xx.x`），说明 Dart Sass 已安装并配置成功。

##### 常见问题排查

* **输入 `sass --version` 提示“无法将 sass 项识别为 cmdlet...”**
  * 确认是否**重启了终端**。
  * 检查环境变量 `Path` 中填写的路径下，是否能直接看到 `sass.bat` 文件。
* **配置好 Dart Sass 后，依然报 `this feature is not available in your current Hugo version`**
  * 运行 `hugo version` 检查输出中是否包含 `+extended`。如果没有，请前往 [Hugo Releases](https://github.com/gohugoio/hugo/releases) 下载 `hugo_extended_..._windows-amd64.zip` 替换原有的 `hugo.exe`。

#### 创建并配置站点

> 以下命令均在'Git Bash'中运行

进入你想存放 Hugo 网站文件夹的目录，执行以下命令：

```bash
hugo new site blog  
```

#### 添加主题

```bash
git clone https://github.com/dillonzq/LoveIt.git themes/LoveIt
```

附更新主题命令：

```bash
cd ./themes/LoveIt/
git pull
```

配置主题

将 根目录\themes\even\exampleSite路径下的config.toml文件复制到根目录下，覆盖掉根目录下的config.toml文件。然后，我们在notepad++中打开并对其作一定的修改就可以直接使用。

#### 配置config.toml

略

#### 设置文章模板

为了更好的使用附加功能，我们提前修改一下模板。这样，每次使用新建一篇文档时候就省去很多麻烦事。
使用Typora文档工具打开themes/tranquilpeak/archetypes中的post.md直接替换为以下的模板：

```yaml
---
title: "{{ replace .Name "-" " " | title }}"
date: {{ .Date }}
lastmod: {{ .Date }}
draft: false
weight: false
categories: [""]
tags: [""] 
```

　接下来在根目录下使用以下命令生成一篇文档吧：

```bash
hugo new post/XXXX.md
```

#### 新建“关于”页面

```bash
hugo new about.md
```

`config.toml`相应位置添加：

```yaml
[[menu.main]]
  name = "关于"
  weight = 50
  identifier = "about"
  url = "/about/"
```

#### 启动博客的本地预览

建议在配置文件中设置好主题，或者使用 –t指令指定主题，在站点的根目录下使用命令进行本地启动，本地启动的命令如下：

```bash
hugo server -D
```

使用浏览器打开 http://localhost:1313 预览。

## 把 Hugo 部署到 GitHub Pages

### 新站点怎么做

1. 在 GitHub 创建源码仓库。想让站点位于 `https://你的用户名.github.io/`，仓库用 `你的用户名.github.io` 命名。用普通仓库名发布项目站点时，默认地址带仓库名，例如 `https://你的用户名.github.io/仓库名/`。
2. 把 Hugo 源码推送到 GitHub。GitHub 仓库页面有对应的远程地址和首次推送命令。已有本地 Git 仓库先用 `git remote -v` 看清当前远程地址，不用重新初始化、删除分支或强制推送。若用 SSH，上传到 GitHub 的是公钥（`.pub`），私钥留在电脑上。
3. 打开仓库的 **Settings → Pages**，把 **Source** 设为 **GitHub Actions**。按 [Hugo 官方部署示例](https://gohugo.io/host-and-deploy/deploy-to-github-pages/) 在 `.github/workflows/` 添加工作流。它会检出源码、运行 Hugo、上传 `public/` 并部署。根据实际源码分支设置触发条件；如果主题用 Git 子模块，检出时也要拉取子模块。
4. 让构建时的 `baseURL` 与 Pages 发布地址一致，尤其注意项目站点里的仓库名前缀；用自定义域名时则以实际域名为准。推送后到 **Actions** 查看构建是否成功，再打开 **Settings → Pages** 显示的网站地址，点一篇文章并检查图片、样式和链接。

### 我的博客用的是哪一种

[Bore’s Notes 的仓库](https://github.com/iwyang/iwyang.github.io) 已经有工作流，不需要照上面再新建一套。我的日常写作在 `develop`；仓库现有的 [部署工作流](https://github.com/iwyang/iwyang.github.io/blob/develop/.github/workflows/deploy.yml) 构建 Hugo，把 `public/` 发布到 `master`，同时部署到自有服务器。这个仓库用的是 **从分支发布**：GitHub Pages 读取 `master` 的根目录。和上一节的 **GitHub Actions** 直接部署是两种配置，不要在同一个站点里混着用。

平时只需要在源码分支提交文章，再推送。不要到 `public/` 目录里另建仓库，也不要手动覆盖发布分支。例如我只改正文时，在源码目录这样做：

```powershell
git status
git add -- content
git diff --cached
git commit -m "更新博客文章"
git push origin develop
```

`git add -- content` 会暂存该目录下的新增、修改和删除，提交前看一眼差异；只想发一篇时，可以把 `content` 换成那篇文章的实际路径。发布后我会检查 [博客](https://bore.vip/) 的文章页；如果首页正常、文章图片却打不开，优先对照 `baseURL`、Pages 路径和资源链接。

## 在 GitHub 上备份源码

保留 `content/`、站点配置、自己修改的 `layouts/` 和 `assets/`、静态文件及工作流。主题是 Git 子模块时，也保留 `.gitmodules` 和子模块所固定的提交。把源码提交到 GitHub 后，可以靠提交历史恢复旧版本；`master` 上的网页产物不能代替源码。不要提交私钥、Token、带密码的配置或未打算公开的资料。

## 备份到Dropbox

这是一份为 Taihe 量身定制的完整教程。我们将配置 GitHub Actions，在你向 `develop` 分支推送代码时，自动将 **bore.vip** 的源码打包为 ZIP 格式，并上传到 Dropbox 的指定深度目录，且始终只保留最新一份。

---

### 第一阶段：准备 Dropbox 权限工具箱

由于 Dropbox 的普通 Token 会过期，我们需要获取一个可用于后续刷新短期访问令牌的 `Refresh Token`。

1. **创建 App**：
* 访问 [Dropbox App Console](https://www.dropbox.com/developers/apps)。
* 点击 **Create app**。
* 选择 **Scoped access** -> **Full Dropbox**。
* 命名你的 App（例如：`Bore-Blog-Backup`）。


2. **勾选权限 (Permissions)**：
* 在 **Permissions** 选项卡中，务必勾选：`files.content.write` 和 `files.content.read`。
* **点击页面底部的 Submit 保存。**


3. **获取 App Key 和 Secret**：
* 在 **Settings** 选项卡中，找到并记录 `App key` 和 `App secret`。


4. **获取授权码 (Code)**：
* 在浏览器打开以下链接（替换 `你的AppKey`）：
`https://www.dropbox.com/oauth2/authorize?client_id=你的AppKey&token_access_type=offline&response_type=code`
* 点击“允许”后，复制显示的**授权码**。


5. **换取 Refresh Token**：
* 在本地终端执行（需使用你的 10808 代理端口）：
```bash
curl -x http://127.0.0.1:10808 https://api.dropbox.com/oauth2/token \
     -d code=你的授权码 \
     -d grant_type=authorization_code \
     -u 你的AppKey:你的AppSecret

```


* 保存返回 JSON 中的 `refresh_token`。

---

### 第二阶段：在 GitHub 仓库配置“保险箱”

为了保护你的隐私，我们需要将密钥存放在 GitHub 的 Secrets 中。

1. 打开你的 GitHub 仓库（存放 Hugo 源码的仓库）。
2. 点击 **Settings** -> **Secrets and variables** -> **Actions**。
3. 点击 **New repository secret**，依次添加：
* `DROPBOX_APP_KEY`
* `DROPBOX_APP_SECRET`
* `DROPBOX_REFRESH_TOKEN`

---

### 第三阶段：编写自动化脚本

在你的仓库根目录下创建文件：`.github/workflows/backup.yml`。

```yaml
name: Push to Dropbox (Develop Zip Backup)

on:
  push:
    branches:
      - develop  # 仅针对 develop 分支生效
  workflow_dispatch: # 允许手动点击按钮触发

jobs:
  backup:
    runs-on: ubuntu-latest
    steps:
      # 1. 下载代码
      - name: Checkout Code
        uses: actions/checkout@v4

      # 2. 创建 ZIP 压缩包
      # 使用 -r 递归压缩，-x 排除 .git。生成在 ../ 以避免文件变动报错。
      - name: Create Zip Archive
        run: zip -r ../backup.zip . -x "*.git*"

      # 3. 获取临时 Access Token
      - name: Refresh Dropbox Token
        id: dropbox_auth
        run: |
          RESPONSE=$(curl https://api.dropbox.com/oauth2/token \
            -d grant_type=refresh_token \
            -d refresh_token=${{ secrets.DROPBOX_REFRESH_TOKEN }} \
            -u ${{ secrets.DROPBOX_APP_KEY }}:${{ secrets.DROPBOX_APP_SECRET }})
          
          TOKEN=$(echo $RESPONSE | jq -r '.access_token')
          echo "ACCESS_TOKEN=$TOKEN" >> $GITHUB_ENV

      # 4. 上传并覆盖
      - name: Upload to Dropbox
        run: |
          # 目标路径：/资料/文档/个人/hugo blog backup/latest_backup.zip
          curl -X POST https://content.dropboxapi.com/2/files/upload \
            --header "Authorization: Bearer ${{ env.ACCESS_TOKEN }}" \
            --header "Dropbox-API-Arg: {\"path\": \"/资料/文档/个人/hugo blog backup/latest_backup.zip\",\"mode\": \"overwrite\",\"autorename\": false,\"mute\": true}" \
            --header "Content-Type: application/octet-stream" \
            --data-binary @../backup.zip

```

---

### 第四阶段：验证与运行

1. **提交代码**：将该配置文件提交并推送至 `develop` 分支。
2. **查看状态**：在 GitHub 仓库的 **Actions** 页面，你会看到名为 `Push to Dropbox` 的任务正在运行。
3. **最终检查**：
* 打开 Dropbox。
* 依次进入文件夹：`资料` > `文档` > `个人` > `hugo blog backup`。
* 确认 `latest_backup.zip` 已成功生成。

### 为什么选择这个方案？

* **空间优化**：使用 `overwrite` 模式，Dropbox 里永远只占一个文件的空间。
* **兼容性高**：ZIP 格式在你常用的 Windows/macOS 环境下兼容性极佳。
* **分支隔离**：完全符合你针对 `develop` 分支进行备份的需求。

**既然你对自动化部署很有研究，需要我帮你再加一段脚本，在备份成功后向你的 Telegram 或企业微信发送一条通知吗？**

## 换电脑后还原源码

换机时我从 GitHub 克隆 `develop`，并同时还原主题子模块：

```powershell
git clone --branch develop --recurse-submodules https://github.com/iwyang/iwyang.github.io.git
cd iwyang.github.io
hugo server -D
```

如果之前普通克隆时漏了主题，在源码目录运行 `git submodule update --init --recursive` 即可。文件齐全、本地预览正常后，就可以继续在原源码分支写文章。自建站点照着做时，换成自己的仓库地址和源码分支。

参考：[GitHub Pages 发布来源配置](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) · [Hugo 官方 GitHub Pages 部署文档](https://gohugo.io/host-and-deploy/deploy-to-github-pages/)
