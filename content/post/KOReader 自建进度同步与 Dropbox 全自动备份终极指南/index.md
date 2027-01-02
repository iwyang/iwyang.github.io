---
title: "KOReader 自建进度同步与 Dropbox 全自动备份终极指南"
slug: "f2d557e4"
description: "在 VPS 上用 Docker 自建 KOReader 进度同步，解决 SQLite 权限报错，并用 Rclone 备份到 Dropbox。"
date: 2026-02-26T22:57:28+08:00
lastmod: 2026-02-26T22:57:28+08:00
draft: false
toc: true
weight: false
image: ""
categories: ["技术"]
tags: ["koreader"]
---
对于多设备（手机、平板）阅读的硬核书友而言，将阅读进度掌握在自己手里是最安心的。本教程将带你在 VPS（如 RackNerd）上使用 Docker 部署私有进度同步服务，并利用 Rclone 实现每天全自动备份到 Dropbox（且云端永远只保留最新的一份压缩包，不占空间）。

---

## 第一部分：服务端部署 (Docker 同步中心)

为了避免端口冲突，我们为同步服务分配 `3002` 端口。

### 1. 创建目录与配置文件

在服务器终端依次运行以下命令，建立工作区：

```bash
mkdir -p ~/docker/book && cd ~/docker/book
vi docker-compose.yml

```

将以下完整配置粘贴进去（按 `Ctrl+O` 保存，`Ctrl+X` 退出）：

```yaml
services:
  # KOReader 进度同步服务器
  kosync:
    image: ghcr.io/nperez0111/koreader-sync:latest
    container_name: kosync
    ports:
      - "3002:3000"
    volumes:
      - ./kosync_data:/app/data
    restart: unless-stopped 

  # Watchtower 自动更新工具 (保持镜像永远最新)
  watchtower:
    image: containrrr/watchtower
    container_name: book-watchtower
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock
    command: --interval 86400
    restart: unless-stopped

```

### 2. 修复数据库权限并启动（关键避坑）

因为 KOReader 同步服务器内部使用 SQLite 数据库，Docker 默认创建的目录权限会导致数据库无法写入。必须手动放开权限：

```bash
# 手动创建数据文件夹
mkdir -p ~/docker/book/kosync_data
# 赋予最高读写权限，解决 SQLite 报错
sudo chmod -R 777 ~/docker/book/kosync_data

# 后台启动服务
docker-compose up -d

```

---

## 第二部分：客户端配置 (KOReader 连通)

**⚠️ 核心注意点：** 很多新手找不到“进度同步”的设置入口，是因为在 KOReader 的“文件浏览器”界面是隐藏该菜单的。**你必须先随便打开一本小说（如 EPUB 或 TXT）进入阅读界面！**

1. **打开小说并激活插件**：
* 随便打开一本书。
* 点击屏幕上方呼出菜单，点击最右侧的 **“扳手/螺丝刀”图标 (工具)** -> **“插件管理”**。
* 勾选并激活 **“进度同步 (Progress sync)”**。


2. **进入同步设置**：
* 保持在阅读界面，点击顶部菜单的 **“扳手”图标 (设置)**。
* 在弹出的列表中向下翻，找到并点击 **“进度同步”**。


3. **对接自建服务器**：
* 点击 **“自定义同步服务器 (Custom sync server)”**。
* 输入你的服务器地址：`http://你的服务器IP:3002`。


4. **注册与登录**：
* 点击 **“账户”** -> **“注册/登录”**，输入你自定义的账号密码。
* **重点**：你的手机和平板必须填**完全一样**的账号密码！


5. **开启同步**：
* 确保菜单中的 **“自动同步进度”** 处于勾选状态。

---

## 第二部分补充：同步后自动更新博客读书进度

KOReader 上传阅读进度后，VPS 每 10 秒读取一次同步服务里已保存的数据。只要读书页显示的**整数百分比**发生变化，VPS 就会请求 GitHub Actions 部署。一次部署触发后，接下来一分钟内的变化会合并处理。GitHub Actions 构建并部署完成后，读书页才会显示新的百分比，所以阅读时可以只在遇到精彩片段时发表书摘。

主动触发服务停了或 GitHub 令牌过期时，只要 KOReader 已成功上传进度，定时部署仍可通过 GitHub 仓库中已有的同步凭据更新页面。发表书摘也会随正常部署刷新进度。

### 1. 确认同步服务和博客已连通

先在 KOReader 阅读界面的「进度同步」里确认已登录，然后打开一本在读的书，点一次 **「立即上传本设备的进度」**。本站使用 `https://book.bore.vip`。要用本节脚本，VPS 和 GitHub Actions 都应能通过 HTTPS 访问同步服务，且服务提供 `GET /syncs/documents` 接口。

博客需已支持 KOReader 百分比显示。本站的 `.github/workflows/deploy.yml` 支持 `workflow_dispatch`，部署时先读取进度，再构建 Hugo。到仓库 **Settings → Secrets and variables → Actions** 检查以下三项。

| 位置 | 名称 | 填写内容 |
| --- | --- | --- |
| Variables | `KOREADER_PROGRESS_URL` | 同步服务地址，如 `https://book.bore.vip` |
| Secrets | `KOREADER_PROGRESS_USER` | KOReader 进度同步用户名 |
| Secrets | `KOREADER_PROGRESS_KEY` | KOReader 进度同步的 `userkey` |

如果读书页已经能显示正确百分比，可以沿用现有值。VPS 脚本使用单独的 GitHub 令牌触发部署，稍后填到 VPS 上。

### 2. 在 GitHub 的 Permissions 里添加 Actions 权限

1. 登录 GitHub，点右上角头像 → **Settings** → 左侧 **Developer settings** → **Personal access tokens** → **Fine-grained tokens** → **Generate new token**。也可以直接打开 [New fine-grained personal access token 页面](https://github.com/settings/personal-access-tokens/new)。
2. 在 **Token name** 填 `KOReader Progress Deploy`。**Resource owner** 选仓库所属账号，**Expiration** 按自己方便续期的时间设置。
3. 在 **Repository access** 选 **Only select repositories**，再选博客仓库。本站的仓库为 `iwyang/iwyang.github.io`。
4. **在同一个 New fine-grained personal access token 页面向下滚到 Permissions 区域，点右上角的 `+ Add permissions`。** 在弹出的权限列表中搜索 **Actions**，勾选仓库的 **Actions** 权限。
5. 回到 **Permissions** 列表，找到 **Actions** 这一行，点右侧 **Access** 下拉框，选择 **Read and write**。GitHub 自动添加的 **Metadata** 保持 **Read-only**。**Account** 权限无需添加。
6. 确认仓库范围和 **Actions → Read and write** 后，点页面底部的 **Generate token**。复制生成的令牌值，稍后直接填到 VPS 配置的 `github_token`。离开页面后 GitHub 不会再显示完整令牌值。

### 3. 找到新版 KOReader 的 userkey 和书籍绑定

`userkey` 位于 KOReader 数据目录的 **`settings/kosync.lua`**。安卓通常在内部存储的 `koreader/settings/kosync.lua`，WSL 或 Linux 常见位置是 `~/.config/koreader/settings/kosync.lua`。打开文件，搜索 `userkey`，复制引号里的完整值。名字写在同一文件的 `username` 字段里。找不到文件时，在阅读界面确认进度同步菜单显示「注销」，然后通过应用菜单正常退出一次，再检查数据目录。 想核对 `userkey` 的保存位置，可以查看 KOReader 官方仓库中的实现。按教程配置时，直接在自己的 `settings/kosync.lua` 里查找即可。 [KOReader 进度同步源码（参考）](https://github.com/koreader/koreader/blob/master/plugins/kosync.koplugin/main.lua)

#### 第一步：在博客绑定新书，显示阅读百分比

1. 在 KOReader 打开新书，确认「进度同步 → 文档匹配方法」选择了「二进制匹配」，然后正常退出以保存设置。
2. 在书籍旁边的同名 `.sdr` 文件夹打开 `metadata.epub.lua`，搜索 `partial_md5_checksum`，复制引号内的值。下面以《遮天》为例。
3. 编辑本地博客仓库的 `content/page/reading/index.md`，在 `books:` 下找到对应书目，把 `progress_id` 加到 `status` 下一行，两者缩进相同。保留原来的封面、简介等字段。

```yaml
books:
   - title: 遮天
     author: 辰东
     status: 在读
     progress_id: "0c8b4ed1422abd755e92673abfbcb92f"
```

4. 在 KOReader 为这本书点「立即上传本设备的进度」。提交博客文件并推送到部署分支（本站为 `develop`）。部署完成后，打开读书页确认这本书显示已同步的百分比。

#### 第二步：在 VPS 添加同一个标识，启用自动部署

第一步配置读书页要读取哪本书的进度。第二步让 VPS 监测这本书，并在整数百分比变化时主动请求 GitHub 部署。首次装服务时，在第 4 节填写配置文件时加入标识即可。已经安装则登录 VPS，执行以下命令打开配置文件。

```bash
sudo nano /etc/koreader-progress-trigger/config.json
```

找到 `documents` 数组，保留已有书籍标识，在最后加上与博客 `progress_id` 完全相同的值。每项用双引号，项与项之间用逗号，最后一项后面不加逗号。以本站添加《遮天》为例，修改后 `documents` 字段如下，其余配置照旧。

```json
"documents": [
  "9f2a9176bfa74f29469f53ce9a651bbe",
  "968f93dd68c32ec63a63be5ffb39154e",
  "0c8b4ed1422abd755e92673abfbcb92f"
]
```

按 Ctrl+O、回车保存，再按 Ctrl+X 退出。先检查 JSON 格式，再重启服务并查看日志。

```bash
sudo /usr/bin/python3 -m json.tool /etc/koreader-progress-trigger/config.json >/dev/null &&
sudo systemctl restart koreader-progress-trigger
sudo journalctl -u koreader-progress-trigger -f
```

测试时，在 KOReader 读到整数百分比变化，再点「立即上传本设备的进度」。日志出现 `GitHub deployment requested.` 后，到 GitHub **Actions** 确认 `workflow_dispatch` 部署成功，再刷新读书页。刚把新书加入监听时，如果已有同步进度，重启后也可能立即触发一次部署。换了 EPUB 版本且标识发生变化时，博客 `progress_id` 和 VPS `documents` 都要更新。

### 4. 下载并在 VPS 安装

脚本适用于装有 Python 3 和支持 `LoadCredential=` 的 systemd（247 或更新版本）的 Linux VPS。先在终端用 `/usr/bin/python3 --version` 和 `systemctl --version` 确认。脚本使用 Python 标准库，独立于前面安装的 Docker 同步服务运行。

安装包 `koreader-progress-trigger.tar.gz` 有两个下载入口，任选其一。

- [博客直接下载](/downloads/koreader-progress-trigger.tar.gz)
- [GitHub 备用下载](https://raw.githubusercontent.com/iwyang/iwyang.github.io/develop/static/downloads/koreader-progress-trigger.tar.gz)

在有 sudo 权限的 VPS 终端执行下面的命令。若 VPS 无法从博客下载，把 `curl` 命令中的地址换成 GitHub 备用链接。也可以在电脑上下载后上传到 VPS 的家目录，再从 `tar` 那一行执行。

```bash
cd ~
curl -fL https://bore.vip/downloads/koreader-progress-trigger.tar.gz -o koreader-progress-trigger.tar.gz
tar -xzf koreader-progress-trigger.tar.gz
cd koreader-progress-trigger

sudo install -d -m 0755 /opt/koreader-progress-trigger
sudo install -m 0644 watch.py /opt/koreader-progress-trigger/watch.py
sudo install -m 0644 koreader-progress-trigger.service /etc/systemd/system/
sudo install -d -m 0700 /etc/koreader-progress-trigger
sudo test -e /etc/koreader-progress-trigger/config.json || sudo install -m 0600 config.example.json /etc/koreader-progress-trigger/config.json
sudo vi /etc/koreader-progress-trigger/config.json
```

| 配置字段 | 填写内容 |
| --- | --- |
| `url` | 同步服务的 HTTPS 地址 |
| `user` | KOReader 进度同步账号 |
| `key` | `kosync.lua` 里 `userkey` 的值 |
| `github_token` | 上一步生成的 GitHub 令牌值 |
| `documents` | 要追踪的书籍标识数组，每个值用双引号包住 |

凭据只写在 VPS 的配置文件。用 `vi` 编辑时按 `i` 开始编辑，填完按 Esc，再输入 `:wq` 并回车保存。使用 `nano` 也可以。

这份安装包以本站为例。若给自己的博客使用，安装前先编辑解压目录中的 `watch.py`，把请求地址里的 `iwyang/iwyang.github.io`、`deploy.yml` 和请求体的 `develop` 改成自己的仓库、工作流文件名和部署分支。工作流需要启用 `workflow_dispatch`。

### 5. 启动服务并验证整条链路

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now koreader-progress-trigger
sudo systemctl status koreader-progress-trigger --no-pager
sudo journalctl -u koreader-progress-trigger -f
```

1. 首次出现 `KOReader progress baseline saved.`，表示脚本已成功读取同步接口并保存对照数据。
2. 在已绑定的书里读到整数百分比跨档，例如从 11% 到 12%，再点 **「立即上传本设备的进度」**。
3. VPS 日志出现 `GitHub deployment requested.` 后，去仓库的 **Actions** 查看部署记录。触发事件应为 `workflow_dispatch`，等待部署成功。按 Ctrl+C 只退出日志查看。
4. 刷新博客的读书页，核对百分比。本站实测一次部署约 21 秒，《剑来》成功更新至 12%。 [部署记录](https://github.com/iwyang/iwyang.github.io/actions/runs/53268519975) · [读书页](/reading/)

#### 重新启用每日定时部署

1. 打开 GitHub 的 [`deploy.yml`](https://github.com/iwyang/iwyang.github.io/blob/develop/.github/workflows/deploy.yml)，确认分支为 `develop`，点击右上角的铅笔图标编辑。
2. 找到文件开头现有的 `on:`。在它下面的 `workflow_dispatch:` 后面加上 `schedule:` 和 `cron` 两行。用空格缩进，`schedule:` 与 `workflow_dispatch:` 对齐，`- cron:` 再多缩进两格。改完后这一段如下。

```yaml
on:
  push:
    branches:
      - develop
  workflow_dispatch:
  schedule:
    - cron: "17 19 * * *"
```

3. 点 **Commit changes**，将改动提交到默认分支 `develop`。如果通过 PR 提交，合并到 `develop` 后才会启用定时触发。
4. 此设置每天在北京时间 **03:17**（UTC **19:17**）排程。到点后可在仓库的 **Actions → GitHub Page Deploy** 查看触发事件为 `schedule` 的运行记录。实际开始时间取决于 GitHub Actions 的调度。

**当前已暂停定时部署，如果 KOReader 进度已上传但博客自动更新异常，可按第 5 节的示例在 `.github/workflows/deploy.yml` 中重新启用每日定时部署。**

### 6. 常见问题和后续维护

| 看到的现象 | 从哪里查起 |
| --- | --- |
| 只有 `baseline saved` | 确认刚上传的是 `documents` 中的一本书，且整数百分比确实跨档。如果刚触发过，等一分钟的间隔结束再看日志。 |
| 日志提示 `KOReader: HTTP 401` | 核对 VPS 配置的同步地址、用户名和 `userkey`，确认对应 KOReader 当前登录的服务。 |
| 日志提示 `GitHub Actions: HTTP 401/403` | 检查令牌是否过期、仓库范围是否正确，以及 **Actions** 是否为 **Read and write**。 |
| GitHub 已部署成功，读书页仍显示旧值 | 查看 Actions 的读取进度步骤，核对仓库中的三项同步配置，以及书目的 `progress_id` 与实际上传的书籍是否一致。 |
| 修改了配置、更新了令牌 | 保存后执行 `sudo systemctl restart koreader-progress-trigger`，再用 `sudo journalctl -u koreader-progress-trigger -n 30 --no-pager` 查看日志。 |
| 想暂停主动触发 | 执行 `sudo systemctl stop koreader-progress-trigger`。每日定时部署仍可继续从同步服务取进度。 |

换 VPS 时，先确认新服务器已接收书籍进度，再按本节重新安装触发服务。若沿用域名和同步账号，原 GitHub 仓库变量和 Secrets 可继续使用。同步域名、用户名或 `userkey` 有变化时，把 VPS 配置和 GitHub Actions 中对应的值一起更新。

---


## 第三部分：云端备份配置 (Dropbox 仅保留最新一份)  

VPS 可能会宕机，但存在 Dropbox 里的数据丢不了。由于我们的 VPS 是没有图形界面的（Headless），这一步的授权接力需要用到你的本地电脑。

### 1. 在 VPS 上安装 Rclone 并开始配置

```bash
sudo curl https://rclone.org/install.sh | sudo bash
rclone config

```

### 2. 详细配置步骤 (无头服务器接力法)

在 `rclone config` 界面中按以下顺序操作：

1. 输入 `n` (新建远程)。
2. 命名为：`dropbox_backup`。
3. 在列表中找到 `Dropbox` 并输入其对应的数字序号。
4. `client_id` 和 `client_secret` 连续按两下回车跳过。
5. `Edit advanced config?` 输入 `n`。
6. **`Use auto config?`** **必须输入 `n**`（因为服务器没浏览器）。

### 3. 本地电脑获取 Token

此时 VPS 会给出一行提示：`rclone authorize "dropbox"`。请按以下步骤借用本地电脑：

1. 在你的 Windows/Mac 电脑上下载 Rclone 压缩包并解压。
2. 打开解压后的文件夹，**点击顶部的地址栏，清空内容并输入 `cmd` 按回车**，直接在这个文件夹下打开黑色命令行窗口。
3. 在黑窗口输入 `rclone authorize "dropbox"` 并回车。
4. 浏览器会自动弹出，登录 Dropbox 并点击“允许”。
5. 回到黑窗口，复制那一长串以 `{"access_token":...}` 开头的代码。

### 4. 完成 VPS 配置

1. 回到 VPS 终端，将刚才复制的长代码粘贴进去，按回车。
2. 确认提示输入 `y`，最后输入 `q` 退出。
3. 测试连接：输入 `rclone lsd dropbox_backup:`，如果不报错说明授权成功！

---

## 第四部分：编写终极自动化脚本 (Cron)

这个脚本的作用是：每天打包数据库 -> 上传到 Dropbox 指定深层目录 -> **自动删除旧备份，永远只保留最新的一份**。

### 1. 创建脚本

```bash
vi ~/docker/book/backup_to_dropbox.sh

```

粘贴以下完整代码：

```bash
#!/bin/bash

# ================= 配置区 =================
REMOTE_NAME="dropbox_backup"

# 【强烈建议】在“个人”目录下再建一个专用的“KOReader备份”文件夹
REMOTE_DIR="资料/文档/个人/KOReader备份" 

SOURCE_DIR="/root/docker/book/kosync_data"
TEMP_BACKUP_DIR="/root/docker/book/backups"
FILE_NAME="kosync_$(date +%Y%m%d_%H%M%S).tar.gz"

# ================= 执行区 =================
mkdir -p $TEMP_BACKUP_DIR

echo "开始打包数据库..."
tar -czvf $TEMP_BACKUP_DIR/$FILE_NAME -C "$(dirname "$SOURCE_DIR")" "$(basename "$SOURCE_DIR")"

echo "正在上传新备份..."
rclone copy $TEMP_BACKUP_DIR/$FILE_NAME $REMOTE_NAME:"$REMOTE_DIR"

echo "正在清理云端旧文件，仅保留最新一份..."
# 【终极安全补丁】：增加了 --include "kosync_*.tar.gz"
# 这样脚本在获取文件列表时，只看 kosync_ 开头的压缩包，绝对不会碰到你的其他文件！
rclone lsf $REMOTE_NAME:"$REMOTE_DIR" --include "kosync_*.tar.gz" --files-only | sort -r | tail -n +2 | while read -r line; do
    if [ -n "$line" ]; then
        echo "安全删除过期备份: $line"
        rclone deletefile $REMOTE_NAME:"$REMOTE_DIR/$line"
    fi
done

rm -f $TEMP_BACKUP_DIR/$FILE_NAME
echo "备份与清理任务全部完成！"
```

### 2. 赋予权限与设置定时任务

```bash
# 赋予脚本运行权限
chmod +x ~/docker/book/backup_to_dropbox.sh

# 打开定时任务编辑器
crontab -e

```

在底部加入这一行（每天凌晨 3:15 自动运行，并生成日志供你日后排错）：

```bash
15 3 * * * /bin/bash /root/docker/book/backup_to_dropbox.sh > /root/docker/book/backup.log 2>&1

```

🎉 **至此，你的“多端阅读+自建同步+自动单例备份”系统已全部搭建完毕！你可以先手动运行一次脚本 `~/docker/book/backup_to_dropbox.sh`，去你的 Dropbox 网页端看看是不是已经躺着那个压缩包了。**

