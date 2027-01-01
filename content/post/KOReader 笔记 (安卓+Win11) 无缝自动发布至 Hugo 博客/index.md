---
title: "KOReader 笔记 (安卓+Win11) 无缝自动发布至 Hugo 博客"
slug: "koreader-sync-ultimate-guide"
description: "在安卓与 Windows 上同步 KOReader 批注，自动发布 Hugo 读书笔记。附安卓、Kindle 与 Windows WSL 朗读插件下载、跨页整句朗读和网络设置教程。"
date: 2026-02-28T19:00:00+08:00
lastmod: 2027-01-01T18:34:10+08:00
draft: false
toc: true
weight: false
image: ""
categories: ["技术"]
tags: ["hugo", "KOReader"]
---

## 新版 HugoSync · 安装、发布与 VPS 迁移

HugoSync 把 KOReader 划线和想法同步到自己的 VPS。WSL 和安卓打开同一份 EPUB，可以互相看到笔记。VPS 收到新书摘后立即尝试推送，网站仍需等待 GitHub Actions 构建部署。书摘沿用本站的独立卡片。下方原有的 FolderSync、Rsync 和朗读教程继续保留。旧脚本和 HugoSync 建议只选一套负责发布。

- [下载 KOReader 插件，Kindle、安卓和 WSL 通用](/downloads/hugosync/hugosync.koplugin.zip) · [**GitHub 备用下载**](https://raw.githubusercontent.com/iwyang/iwyang.github.io/develop/static/downloads/hugosync/hugosync.koplugin.zip)
- [下载 Debian VPS 安装包](/downloads/hugosync/hugosync-debian.tar.gz) · [**GitHub 备用下载**](https://raw.githubusercontent.com/iwyang/iwyang.github.io/develop/static/downloads/hugosync/hugosync-debian.tar.gz)
- [Debian 安装 Docker Engine 和 Compose 插件](https://docs.docker.com/engine/install/debian/)

### 一、在 Debian VPS 安装

准备一台 Debian x86_64 VPS，安装 Nginx 和 Docker Compose v2。把同步域名的 A 记录指向 VPS 公网 IPv4，开放 TCP 80 和 443。残留的 AAAA 记录也要更新或删除。使用 Cloudflare 管理 DNS 时，初次配置可以用「仅 DNS」。下文用 `x.bore.vip` 举例，换成自己的域名时，设备配置也用相同地址。

```bash
sudo apt-get update
sudo apt-get install -y nginx certbot python3 curl git openssh-client ca-certificates util-linux
docker compose version
sudo systemctl enable --now nginx
```

进入 VPS 的 root shell 下载并解压。**迁移旧 VPS 时，先备份和恢复数据，再运行 install.sh。**

```bash
sudo -i
umask 077
curl -fL https://bore.vip/downloads/hugosync/hugosync-debian.tar.gz -o /tmp/hugosync-debian.tar.gz
mkdir -p /opt/hugosync-x
tar -xzf /tmp/hugosync-debian.tar.gz -C /opt/hugosync-x
cd /opt/hugosync-x
bash install.sh x.bore.vip
```

也可在命令末尾加上新 VPS 的 IPv4，安装时会先检查 DNS。Certbot 首次运行会询问邮箱和条款。安装器通过 Nginx 提供 `https://x.bore.vip/sync`，API 仅绑定在 `127.0.0.1:8877`。如果 Nginx 已配置同一个域名，安装器会停止，保留已有站点。可先用 `nginx -T` 查配置，再合并本包的反代规则。容器首次构建需要从 Docker Hub 拉取 Python 镜像，并从 PyPI 安装依赖。

在电脑上验证 HTTPS：

```powershell
curl.exe -i -H "Content-Type: application/json" -d "[]" https://x.bore.vip/sync
```

返回 **HTTP 401** 和 `Unauthorized` 表示接口可访问，且正确拒绝了没有携带设备令牌的请求。根路径返回 404 属于正常行为。此时可以测试同步，博客自动发布还没开启。

### 二、安装 WSL、安卓和 Kindle 插件

1. 完全退出两台设备的 KOReader，把解压得到的整个 `hugosync.koplugin` 放到各自数据目录的 `plugins/`。
2. 通过 SSH/SFTP 从 VPS 下载设备配置。WSL 使用 `/opt/hugosync-x/devices/wsl/config.json`，安卓使用 `/opt/hugosync-x/devices/android/config.json`。两边都把文件放在自己的 `hugosync/config.json`。安卓数据目录通常为 `内部存储/koreader/`。WSL 可运行 `find "$HOME" /opt -name settings.reader.lua -print 2>/dev/null` 确认实际数据目录。
3. 两台设备打开**同一份 EPUB 文件**。先在已有笔记的旧设备点 **工具 → HugoSync → 立即同步**，然后在新设备打开同一本书，点 **只拉取本书标注**。先拿一本书验证，再迁移其他书。
4. 如果找不到配置，按插件弹窗里的完整路径检查。更新插件时保留 `hugosync/` 数据目录。`config.json` 中的设备令牌留在本机和 VPS，勿上传 GitHub。

| 菜单 | 用途 |
|---|---|
| 立即同步 | 上传本书改动并拉取其他设备笔记。 |
| 只拉取本书标注 | 拉取更新，不上传本机的新改动。 |
| 自动同步设置 | 分别控制自动上传、自动拉取和 EPUB 双向同步。 |
| 博客与删除 | 处理说明冲突，控制删除划线时是否撤下博客卡片。 |

开书后约 1 秒开始自动拉取，阅读时约每 15 秒检查一次。保存划线或想法后约 1 秒尝试上传。断网时，保留本机笔记，恢复后可回到本书点「立即同步」。双向同步适用于同版本 EPUB 的划线和想法。电子书文件、PDF 双向标注和阅读进度需要另行处理。

#### Kindle 安装与 CA 证书修复

如果同步时提示「TLS：找不到 KOReader 的 CA 证书文件」，从文章顶部重新下载插件。新版在插件内附带 CA 证书，设备找不到可读的 CA 文件时会用它继续校验 HTTPS。

1. 完全退出 Kindle 上的 KOReader，用 USB 将 Kindle 接到电脑。
2. 解压后把整个 `hugosync.koplugin` 文件夹复制到 Kindle 的 `koreader/plugins/`，覆盖同名目录。确认 `ca-bundle.crt` 与 `main.lua` 在同一层。
3. 已配置过同步时，保留 `koreader/hugosync/config.json`。首次安装时，将 VPS 上的 `/opt/hugosync-x/devices/kindle/config.json` 复制到这个位置。
4. 安全弹出 Kindle，重新打开 KOReader。打开与另一台设备相同版本的 EPUB，选择 **工具 → HugoSync → 立即同步**。

### 三、启用博客发布

本站的 VPS 会向 `iwyang/iwyang.github.io` 的 `develop` 分支推送。使用其他仓库时，需要先调整安装包的 `enable-publish.sh`、`publish.sh` 和内容目录。启用之前，先为当前仓库创建一把独立部署密钥。已有密钥请保留。

```bash
install -d -m 700 /root/.ssh
test -e /root/.ssh/hugosync-blog || ssh-keygen -t ed25519 -f /root/.ssh/hugosync-blog -N '' -C hugosync
cat /root/.ssh/hugosync-blog.pub
```

把公钥加入 GitHub 仓库的 **Settings → Deploy keys → Add deploy key**，勾选 **Allow write access**。首次 SSH 连接时，核对 GitHub 的主机指纹再确认。GitHub 会报告是否成功认证，它不提供交互式 SSH shell。然后在 VPS 执行以下命令。 [GitHub 官方 SSH 指纹](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/githubs-ssh-key-fingerprints)

```bash
ssh -T -o IdentitiesOnly=yes -i /root/.ssh/hugosync-blog git@github.com
cd /opt/hugosync-x
bash enable-publish.sh
```

只在一台 VPS 上启用发布。用一条测试划线验证 **KOReader 同步 → VPS 收到 → develop 有提交 → GitHub Actions 部署 → 博客出现卡片**。新书摘使用旧版中文目录命名，已发布的书摘保留原链接。只划线也会发布，含 `#私密` 或 `#草稿` 的说明仍只保存在 VPS。

要从 GitHub 同步修改，在 `develop` 编辑 HugoSync 生成的 `index.md`，只改 `<hr class="note-divider"><p>…</p>` 中的说明文字，换行用 `<br>`。标题、标签、原文和排版照常保留。两处同时修改时，在设备端的 **博客与删除 → 处理本书说明冲突** 选择版本。删除整条划线和删除已关联的 GitHub 书摘都能联动。旧脚本生成的文章没有标注关联，仍按原方式管理。

### 四、更换 VPS 或公网 IP

**只是同一台 VPS 换 IP**：更新同步域名的 A 记录，检查 AAAA、防火墙和 Nginx。证书签给域名，机器和域名都没变时通常无需重签。KOReader 用域名连接，设备配置通常不用改。SSH、SFTP 和服务商防火墙中写死的 IP 要换成新值。

**更换整台 VPS**：GitHub 上已发布的文章会保留。两台阅读设备之间的历史标注、令牌及冲突记录在 VPS 的数据库里，要一起迁移。先在新机准备 Docker、Nginx 和安装包，暂缓发布。

1. 在旧设备先完成一次同步。然后在旧 VPS 停止发布和同步接口，以免复制过程中仍有数据写入。新版安装包中的 `backup-state.sh` 可复制到旧 VPS 的安装目录使用。

   ```bash
   sudo -i
   cd /opt/hugosync-x
   systemctl disable --now hugosync-publish.path hugosync-publish.timer
   systemctl stop hugosync-publish.service
   docker compose stop api
   bash backup-state.sh /root/hugosync-state.tgz
   ```

2. 用自己的 SSH/SFTP 把备份传到新 VPS 的 /root/。它包含 SQLite 数据、设备配置和令牌，请私下保存。也可以从电脑中转：

   ```powershell
   scp root@旧VPS地址:/root/hugosync-state.tgz .
   scp .\hugosync-state.tgz root@新VPS地址:/root/
   ```

   新机装好软件、解压安装包后，在 API 尚未启动时恢复。

   ```bash
   sudo -i
   cd /opt/hugosync-x
   if [ ! -e data/notes.db ] && [ ! -e .env ]; then
       tar -xzf /root/hugosync-state.tgz -C /opt/hugosync-x &&
           sed -i -E 's/^PUBLISH=.*/PUBLISH=no/; s/^PUBLISH_IMMEDIATE=.*/PUBLISH_IMMEDIATE=no/' .env
   else
       echo '已有数据库或配置，未恢复备份'
   fi
   ```

   如果检查不通过，请先核对已有数据。备份使用 SQLite 的在线备份接口，不需要另外搬运 WAL 文件。备份不包含 GitHub 私钥、TLS 证书或电子书文件。

3. 把 DNS 指到新 IP。确认解析生效后，在新 VPS 运行 `bash install.sh x.bore.vip 新VPS的IPv4`，把最后一项替换为实际 IPv4。Certbot 会在新机申请证书。**保留原同步域名，并恢复旧令牌时，客户端无需更改。** 如果同步域名也变了，改两台设备 `config.json` 的 `url` 即可。只换设备令牌时，则重新下载对应设备配置。
4. 在新 VPS 验证接口，并用 WSL、安卓拉取旧书笔记。为新机配置仓库部署密钥，再运行 `enable-publish.sh`。确认同步与发布正常后，下线旧服务器并撤销旧部署密钥。同一时间只让一台 VPS 写博客。

### 五、常见问题

| 现象 | 先检查 |
|---|---|
| 安卓 HTTPS 失败 | 域名、证书和安卓系统时间。手机切换 Wi-Fi 或移动网络对照，检查是否留有旧 AAAA。 |
| HTTP 401 | 检查设备令牌是否来自当前 VPS。如果是全新安装，重新复制对应配置。 |
| 笔记没有在另一台设备出现 | 确认两边打开的是同一份 EPUB，且启用了双向同步。先上传，再到另一台只拉取。 |
| VPS 收到了但网站没更新 | 运行 `journalctl -u hugosync-publish.service -n 50 --no-pager`，再看 GitHub Actions 的构建结果。 |
| 更换 VPS 后客户端还连到旧 IP | 核对 DNS 缓存与 AAAA，并确认旧服务器已暂停发布。 |

---


对于习惯使用 KOReader 阅读（比如追《剑来》等网文）的极客来说，如何优雅地将高亮笔记汇集并展示出来，一直是个不断优化的命题。

本篇终极指南将带你从零开始，在 Linux VPS 上搭建一套坚不可摧的自动化系统。无论你是躺在床上用**安卓手机**看书，还是坐在电脑前用 **Windows 11 / WSL2** 阅读，只需轻轻一点，1 到 2 秒钟内，经过时间格式化、排版精美且完美分离“原著引文与个人想法”的**独立卡片式读书笔记**，就会自动挂载着专属标签，出现在你的 Hugo 博客上。

---

## 阶段一：本地端自动化搬运配置 (双端齐下)

我们需要建立一条从阅读设备到 VPS 的“私有通道”。你可以根据自己的阅读场景，配置手机端或 PC端（或两者皆备）。

### 场景 A：手机端自动化搬运 (FolderSync)
我们需要做到**“阅后即焚”**，防止旧笔记重复同步死循环。`FolderSync`一定要先开启`管理所有文件`的权限。

1. **KOReader 导出设置**：阅读时划线，在菜单中选择“导出标注” -> 格式选择 Markdown。文件默认存放在手机的 `/storage/emulated/0/koreader/clipboard/` 目录下。
2. **配置 FolderSync App**：
   * 在 App 内添加 **SFTP** 账户，填入 VPS 的 IP、端口 `22` 以及 root 账号密码。
3. **创建文件夹同步对**：
   * **同步类型**：选择 **“到右侧文件夹”**（单向上传至 VPS）。
   * **同步选项**：**必须勾选“同步后删除源文件”（Delete source files after sync）**。这是为了实现“阅后即焚”。
   * **本地目录**：选择手机的 `/koreader/clipboard/`。
   * **远程目录**：在 VPS 上新建并选择 `/root/Koreader`。
   * **调度**：开启 **“即时同步”**。

### 场景 B：Win11 WSL2 极速推送与软件安装 (Rsync + SSH 触发)
如果你在电脑上阅读，配置 WSL 环境并使用脚本主动推送是最高效的方式。

1. **Win11 安装 WSL2**：
   在 PowerShell (管理员) 中先执行 `wsl --install` ，然后重启。接着执行 `wsl --install -d Ubuntu`，安装后设置 Ubuntu 账号密码，默认是用户名是`Administrator`，改成`yang`

   > PS：如果安装失败，查看附录

2. **开启镜像网络模式 (关键)**：
   按下 `Win + R` 输入 `%UserProfile%`，新建或修改 `.wslconfig` 文件，填入：

   ```ini
   [wsl2]
   memory=2GB
   networkingMode=mirrored
   autoProxy=true

*注意：切勿添加 `localhostForwarding=true`，镜像模式下两端已共享网络，保留会引发报错。*（win10 lstc2021网络看附录）

3. **执行重启命令**：
   在 PowerShell 中输入 `wsl --shutdown`。然后重新打开 Ubuntu 终端，**网络配置**即刻生效。

4. **避坑与准备：在 WSL 中安装 KOReader (可选)**：
* 💡 **路径避坑**：如果你是从管理员 PowerShell 直接输入 `wsl` 进入的，你的提示符可能会显示在 `/mnt/c/Windows/system32`。**强烈建议**：在 WSL 里操作时，养成进终端先输入 `cd ~` 的习惯，回到你的 Linux 家目录（即 `/home/yang`）。在 `/mnt/c/`（Windows 分区）下操作 Linux 文件的性能非常差，且容易遇到权限限制问题（Permission Denied）。
* **创建目录与下载安装包**：刚装好的 Ubuntu 不会默认创建 `Downloads` 等常用文件夹，我们需要手动创建并下载：
```bash
# 1. 刷新软件源列表，防止系统因包列表太旧而在安装依赖时报 404 错误
sudo apt update

# 2. 创建下载目录并进入 (-p 参数非常稳，父目录不存在也会一并创建)
mkdir -p ~/Downloads
cd ~/Downloads

# 3. 下载 KOReader 安装包
wget https://github.com/iwyang/backup/releases/download/koreader-v2026.07.1/koreader_2026.07.1-1_amd64.deb

# 4. 消除 _apt 安全权限警告 (让沙盒用户有权读取这个本地安装包)
sudo chmod 644 ./koreader_2026.07.1-1_amd64.deb

# 5. 执行安装 (系统会自动下载并补齐 alsa-lib 等所需环境依赖)
sudo apt-get install -f
sudo dpkg -i /home/yang/Downloads/koreader_2026.07.1-1_amd64.deb
rm ./koreader_2026.07.1-1_amd64.deb

# 6. 修复标题栏“豆腐块”乱码 （wsl --shutdown 生效）
sudo apt install fonts-noto-cjk -y && sudo fc-cache -f -v

# 7. 回到主目录
cd
```


* 🏁 **最后的冲刺**：执行完安装后，你可以尝试直接输入 `koreader` 来启动它！


5. **配置免密登录**：在 WSL 终端中执行 `ssh-keygen -t ed25519`，然后用 `ssh-copy-id -p 22 root@你的VPS_IP` 发送公钥。
6. **测试免密登录**：
```bash
ssh -p 22 root@198.23.251.69
```


*如果直接进入了 VPS 而没有弹密码框，说明配置成功。输入 `exit` 退回 WSL。*
如果还需密码，设置权限：
* **强制修正权限**
登录VPS，SSH 对 `root` 用户目录的权限极其敏感。执行这三行：


```bash
chmod 700 /root
chmod 700 /root/.ssh
chmod 600 /root/.ssh/authorized_keys

```


* **检查文件所有权**
虽然你用的是 root，但最好确认一下文件是否归属正确：


```bash
chown -R root:root /root/.ssh

```


7. **创建本地一键推送脚本**： 在 WSL 中执行 `vi ~/sync_notes.sh`，贴入以下代码（注意修改用户名和 IP），并赋予执行权限 `chmod +x ~/sync_notes.sh`：

```bash
#!/bin/bash
# 功能: 同步 KOReader 笔记至 VPS，并远程瞬间唤醒切割引擎
USER_NAME="yang"
LOCAL_NOTE_DIR="/home/$USER_NAME/.config/koreader/clipboard/"  
LOG_FILE="/home/$USER_NAME/koreader_sync.log"
REMOTE_USER="root"
REMOTE_IP="你的VPS_IP"
REMOTE_PORT="22" 
REMOTE_DIR="/root/Koreader/" 
REMOTE_SCRIPT="/root/scripts/sync_notes.sh" 

if [ ! -d "$LOCAL_NOTE_DIR" ]; then exit 1; fi

echo "正在将笔记同步至 VPS ($REMOTE_IP)..."
rsync -avz -e "ssh -p $REMOTE_PORT" --delete "$LOCAL_NOTE_DIR" "$REMOTE_USER@$REMOTE_IP:$REMOTE_DIR" >> "$LOG_FILE" 2>&1

if [ $? -eq 0 ]; then
    echo "正在通知 VPS 执行笔记切割与发布..."
    # 附带 --now 参数，VPS 处理完瞬间退出，本地永不卡死
    ssh -p $REMOTE_PORT $REMOTE_USER@$REMOTE_IP "bash $REMOTE_SCRIPT --now" >> "$LOG_FILE" 2>&1
else
    echo "❌ 同步失败，请检查网络。" >> "$LOG_FILE"
    exit 1
fi

```

---

+ **如果WSL用的是root**

```bash
#!/bin/bash
# 功能: 同步 KOReader 笔记至 VPS，并远程瞬间唤醒切割引擎

# 👇 核心修改：路径全部指向本地的 /root 目录
LOCAL_NOTE_DIR="/root/.config/koreader/clipboard/"  
LOG_FILE="/root/koreader_sync.log"

# VPS 端信息保持不变
REMOTE_USER="root"
REMOTE_IP="你的VPS_IP" # 记得填入你的实际 IP，比如 198.23.251.69
REMOTE_PORT="22" 
REMOTE_DIR="/root/Koreader/" 
REMOTE_SCRIPT="/root/scripts/sync_notes.sh" 

if [ ! -d "$LOCAL_NOTE_DIR" ]; then 
    echo "❌ 找不到笔记目录: $LOCAL_NOTE_DIR"
    exit 1
fi

echo "正在将笔记同步至 VPS ($REMOTE_IP)..."
rsync -avz -e "ssh -p $REMOTE_PORT" --delete "$LOCAL_NOTE_DIR" "$REMOTE_USER@$REMOTE_IP:$REMOTE_DIR" >> "$LOG_FILE" 2>&1

if [ $? -eq 0 ]; then
    echo "正在通知 VPS 执行笔记切割与发布..."
    ssh -p $REMOTE_PORT $REMOTE_USER@$REMOTE_IP "bash $REMOTE_SCRIPT --now" >> "$LOG_FILE" 2>&1
else
    echo "❌ 同步失败，请检查网络。" >> "$LOG_FILE"
    exit 1
fi
```

+ 更新权限

```bash
chmod +x /root/sync_notes.sh
```

## 阶段二：VPS 基础环境与 Git 深度配置

为了让后台脚本能全自动推送到 GitHub，必须在 VPS 上安装所需软件，并打通云端提交通道。

### 1. 安装基础依赖 (Git, SSH, inotify, Perl)

```bash
apt update && apt upgrade -y
apt install git openssh-client inotify-tools perl -y

```

### 2. 配置 Git 全局身份

```bash
git config --global user.name "你的GitHub用户名"
git config --global user.email "你的GitHub注册邮箱"

```

### 3. 生成 SSH 密钥并对接 GitHub

生成高强度的 `ed25519` 密钥对（**执行后一路回车，千万不要设置密码，否则后台脚本会卡死**）：

```bash
ssh-keygen -t ed25519 -C "你的GitHub邮箱"

```

复制公钥内容 `cat ~/.ssh/id_ed25519.pub`，前往 GitHub **Settings** -> **SSH and GPG keys** 添加。

### 4. 克隆仓库与忽略日志

现在 `.processed_notes.log` 已改为存放在博客仓库之外（`/root/scripts/.processed_notes.log`），新部署**无需**再将其加入 `.gitignore`。

```bash
cd /root
git clone git@github.com:你的用户名/你的仓库名.git
cd /root/你的仓库名
# 仅旧用户需要（新部署无需执行）：若此前已追踪 .processed_notes.log
git rm --cached .processed_notes.log
echo ".processed_notes.log" >> .gitignore
git add .gitignore
git commit -m "Chore: 忽略同步记录日志文件"
git push origin develop

```

---

## 阶段三：部署坚不可摧的核心引擎 (纯净双轨模式)

这份终极版 VPS 脚本包含了强大的 Perl 智能切割引擎，它具备三大极客特性：

1. **自动释放机制**：单文件部署，运行自动生成 Perl 引擎。
2. **防 DOM 崩溃装甲**：利用 `<hr>` 隔离带与魔法注释，彻底解决 Hugo 渲染幽灵空行的问题。
3. **双轨触发系统**：既能 24 小时监听手机上传 (`inotify`)，又能秒级响应 WSL 的主动调用 (`--now` + `moved_to` 识别)。

创建脚本：`mkdir -p /root/scripts && vi /root/scripts/sync_notes.sh`

```bash
#!/bin/bash
# ==========================================================
# 脚本：sync_notes.sh (VPS 端完全体)
# 功能：自动生成 Perl 引擎、排版推送、智能自毁检测与优先备份
# ==========================================================

# --- 1. 核心配置区 ---
WATCH_DIR="/root/Koreader"               
BLOG_DIR="/root/iwyang.github.io"        
CONTENT_DIR="$BLOG_DIR/content/shuoshuo" 
BACKUP_DIR="$BLOG_DIR/vps-backup"
PROCESSED_LOG="/root/scripts/.processed_notes.log" # 存放在 $BLOG_DIR 外，防止 git reset --hard / git clean -fd 清空去重历史
PERL_ENGINE="/root/scripts/split_notes.pl"
SERVICE_FILE="/etc/systemd/system/koreader-sync.service"

mkdir -p "$WATCH_DIR" "$CONTENT_DIR" "$(dirname "$PROCESSED_LOG")"
touch "$PROCESSED_LOG"

# --- 2. 自动释放 Perl 切割引擎 ---
cat << 'PERL_EOF' > "$PERL_ENGINE"
use utf8;
use POSIX qw(strftime);
binmode(STDOUT, ":utf8");

my $file_path = $ARGV[0];
my $content_dir = $ARGV[1];

open(my $fh, '<:encoding(UTF-8)', $file_path) or exit;
my $raw = join("", <$fh>);
close($fh);

$raw =~ s/\r//g;
$raw =~ s/^\s*\[?在书中查看\]?.*$//mg; 
$raw =~ s/^_?Generated at:.*_?$//mg; 

my @chunks = split(/(?=(?:\*\* ?)?Page\s+\d+\s+@)/, $raw);
my $header = shift @chunks; 

my ($book, $author, $current_chapter) = ("未知书名", "未知作者", "未知章节");
if ($header =~ /^\s*#\s+([^\n]+)/m) { $book = $1; $book =~ s/^\s+|\s+$//g; }
if ($header =~ /^\s*#####\s+([^\n]+)/m) { $author = $1; $author =~ s/^\s+|\s+$//g; }
while ($header =~ /^\s*##\s+([^\n]+)/mg) { 
    my $c = $1; $c =~ s/^\s+|\s+$//g;
    $current_chapter = $c if $c ne ""; 
}

my %months = (January=>"01", February=>"02", March=>"03", April=>"04", May=>"05", June=>"06", July=>"07", August=>"08", September=>"09", October=>"10", November=>"11", December=>"12");

foreach my $chunk (@chunks) {
    next if $chunk =~ /^\s*$/; 
    
    my $next_chapter = "";
    while ($chunk =~ s/^\s*##\s+([^\n]*)$//m) {
        my $c = $1; $c =~ s/^\s+|\s+$//g;
        $next_chapter = $c if $c ne "";
    }
    $chunk =~ s/^\s*#{2,3}\s*$//mg;

    my ($page, $formatted_time, $dir_time, $fm_date, $slug) = ("", "", "", "", "");
    
    if ($chunk =~ s/^\s*(?:\*\* ?)?Page\s+(\d+)\s+@\s+(\d{1,2})\s+([a-zA-Z]+)\s+(\d{4})\s+(\d{2}):(\d{2}):(?:\d{2})\s+(AM|PM)\*?\*?\s*//i) {
        $page = $1; 
        my $d = $2; my $mon = ucfirst(lc($3)); my $y = $4; my $h = $5; my $m = $6; my $ampm = uc($7);
        my $m_num = $months{$mon} || "01";
        $h += 12 if ($ampm eq "PM" && $h < 12);
        $h = 0 if ($ampm eq "AM" && $h == 12);
        $formatted_time = sprintf("%04d-%02d-%02d %02d:%02d", $y, $m_num, $d, $h, $m);
        $dir_time = sprintf("%04d-%02d-%02d %02d-%02d", $y, $m_num, $d, $h, $m);
        $fm_date = sprintf("%04d-%02d-%02dT%02d:%02d:00+08:00", $y, $m_num, $d, $h, $m);
        $slug = sprintf("note-%04d%02d%02d%02d%02d-%s", $y, $m_num, $d, $h, $m, $page);
    } elsif ($chunk =~ s/^\s*(?:\*\* ?)?Page\s+(\d+)\s+@\s+(\d{4})-(\d{2})-(\d{2})\s+(\d{2}):(\d{2})\*?\*?\s*//) {
        $page = $1; my $y = $2; my $m_num = $3; my $d = $4; my $h = $5; my $m = $6;
        $formatted_time = "$y-$m_num-$d $h:$m";
        $dir_time = "$y-$m_num-$d $h-$m";
        $fm_date = sprintf("%04d-%02d-%02dT%02d:%02d:00+08:00", $y, $m_num, $d, $h, $m);
        $slug = sprintf("note-%04d%02d%02d%02d%02d-%s", $y, $m_num, $d, $h, $m, $page);
    } else { next; }

    my $note = "";
    if ($chunk =~ m/^\s*---\s*$/m) {
        my @parts = split(/^\s*---\s*$/m, $chunk, 2);
        $chunk = $parts[0];
        $note = $parts[1] if @parts > 1;
    }

    $chunk =~ s/^\s+|\s+$//g; $chunk =~ s/^\*+//; $chunk =~ s/\*+$//;
    $chunk =~ s/^\s+|\s+$//g; $chunk =~ s/^/> /mg;
    if ($note) { $note =~ s/^\s+|\s+$//g; $note =~ s/^\*+//; $note =~ s/\*+$//; $note =~ s/^\s+|\s+$//g; }

    my $final_text = $chunk;
    if ($note ne "") {
        $final_text .= "\n\n<hr class=\"note-divider\">\n\n$note";
    }
    
    next if $final_text =~ /^\s*$/; 

    my $display_title = "书摘：《$book》- 第${page}页 ($dir_time)";
    my $target_dir = "$content_dir/$display_title";
    system("mkdir", "-p", $target_dir);
    my $target_file = "$target_dir/index.md";
    
    open(my $out, '>:encoding(UTF-8)', $target_file) or next;
    print $out <<"MARKDOWN";
---
title: "$display_title"
date: "$fm_date"
slug: "$slug"
lastmod: "$fm_date"
draft: false
toc: false
weight: false
categories: [""]
shuoshuotags: ["书摘"]
---

<div class="book-note-card">

### 📚 《$book》 <small>👤 $author · 🔖 $current_chapter · 📍 第 ${page} 页</small>

$final_text

</div>
MARKDOWN
    close($out);
    if ($next_chapter ne "") { $current_chapter = $next_chapter; }
}
PERL_EOF
chmod +x "$PERL_ENGINE"

# --- 3. 核心处理逻辑 (防误杀+优先备份机制) ---
run_process() {
    local FILE=$1
    echo "[$(date)] 🔄 正在处理新文件: $FILE"
    
    cd "$BLOG_DIR" || exit
    
    # 【步骤 A】：先强制对齐云端。如果云端把 vps-backup 删了，本地也会被同步删掉。
    git fetch origin
    git reset --hard origin/develop
    git clean -fd 

    # 【步骤 B】：绝对优先备份检测！
    # 如果目录不存在（被误删）或有更新，立刻拦截，先完成备份！
    echo "[$(date)] 🛡️ 正在执行系统安全与备份自检..."
    if [ ! -d "$BACKUP_DIR" ]; then
        echo "[$(date)] 🚨 警告：云端备份夹丢失，正在强制重建并优先备份！"
        mkdir -p "$BACKUP_DIR"
    fi
    
    cp "$0" "$BACKUP_DIR/sync_notes.sh"
    [ -f "$SERVICE_FILE" ] && cp "$SERVICE_FILE" "$BACKUP_DIR/"
    
    git add "$BACKUP_DIR"
    if ! git diff --staged --quiet; then
        git commit -m "Backup: Auto-update VPS scripts [$(date +'%Y-%m-%d %H:%M')]"
        git push origin develop
        echo "[$(date)] ✅ 运维脚本已优先安全送达云端！"
    fi

    # 【步骤 C】：后方安全确认完毕，开始处理真正的笔记
    echo "[$(date)] ✂️ 正在进行书摘切割排版..."
    perl "$PERL_ENGINE" "$WATCH_DIR/$FILE" "$CONTENT_DIR"

    git add .
    if ! git diff --staged --quiet; then
        git commit -m "Auto-publish: 批量书摘拆分 ($FILE)"
        git push origin develop
        echo "[$(date)] 🚀 笔记最终推送成功！"
    else
        echo "[$(date)] 💡 笔记无变化，跳过推送。"
    fi
}

# --- 4. 逻辑分流 A：WSL 主动唤醒 (无阻断) ---
if [ "$1" == "--now" ]; then
    echo "收到主动触发信号，扫描新笔记..."
    for f in "$WATCH_DIR"/*.md; do
        [ -e "$f" ] || continue
        FILENAME=$(basename "$f")
        if ! grep -Fxq "$FILENAME" "$PROCESSED_LOG"; then
            run_process "$FILENAME"
            # 记录已处理，防止重复
            echo "$FILENAME" >> "$PROCESSED_LOG"
        fi
    done
    exit 0 # 处理完立刻退出，释放本地终端
fi

# --- 5. 逻辑分流 B：24小时守护进程模式 ---
echo "🚀 哨兵已就位，正在监听 $WATCH_DIR"
inotifywait -m -e close_write -e moved_to --format '%f' "$WATCH_DIR" | while read FILE
do
    if [[ "$FILE" == *.md ]] && [[ "$FILE" != .* ]]; then
        if ! grep -Fxq "$FILE" "$PROCESSED_LOG"; then
            run_process "$FILE"
            echo "$FILE" >> "$PROCESSED_LOG"
        fi
    fi
done
```

赋予执行权限。如果日后**更新脚本**，请执行以下命令踢掉旧进程：

```bash
chmod +x /root/scripts/sync_notes.sh
pkill -9 -f sync_notes.sh
systemctl restart koreader-sync

```

---

## 阶段四：注册系统服务与实时监控

将脚本做成系统服务，确保 VPS 重启后依然坚守岗位。

### 1. 创建服务

```bash
vi /etc/systemd/system/koreader-sync.service

```

填入以下配置：

```ini
[Unit]
Description=KOReader Notes Auto-Sync Service
After=network.target

[Service]
Type=simple
User=root
ExecStart=/bin/bash /root/scripts/sync_notes.sh
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target

```

### 2. 激活并启动服务

```bash
systemctl daemon-reload
systemctl enable --now koreader-sync

```

### 3. 极客排错利器：实时日志监控

这是测试整个链路是否畅通的最强武器。手机点击导出或 WSL 运行同步后，在 VPS 终端输入以下命令，即可如同看电影一般实时观察处理全过程：

```bash
journalctl -u koreader-sync -f

```

---

## 阶段五：定时清理大扫除 (Cron)

传到 VPS 上的 `.md` 原始笔记是我们最后的“容错备份”。让 VPS 保留它们 7 天后再自动销毁。

1. 输入 `crontab -e` 开启定时任务编辑器。
2. 在末尾添加以下规则（每天凌晨 4 点查杀 7 天前的笔记）：

```bash
0 4 * * * find /root/Koreader -type f -name "*.md" -mtime +7 -delete

```

---

## 阶段六：修复 GitHub Actions 并发冲突 (防连环车祸)

如果你一次性导出了多篇独立笔记，VPS 会连续进行多次 `git push`。这会导致 GitHub 瞬间触发多个并行编译任务，引发 `non-fast-forward` 冲突报错。

**解决方案：给 GitHub Actions 加上排队机制。**

打开你博客仓库中的 `.github/workflows/deploy.yml` 文件，在文件顶部加入 `concurrency` 队列指令：

```yaml
name: GitHub Page Deploy

on:
  push:
    branches:
      - develop
  workflow_dispatch:

# 👇 核心：完美的防并发“排队”机制，杜绝多任务撞车报错 👇
concurrency:
  group: ${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: true

env:
  TZ: Asia/Shanghai
# ...下面保持原样...

```

---

## 阶段七：Windows 桌面一键同步 (终极体验)

每次同步都要打开 WSL 终端敲代码？不够极客。我们来制作一个能在 Windows 桌面上双击运行，并且带有**智能倒计时关闭功能**的批处理脚本。

1. 在 Windows 电脑桌面上，右键 -> 新建 -> 文本文档。
2. 重命名为 `win11同步读书笔记.bat`（注意要删掉 `.txt` 后缀）。
3. 右键点击并在记事本中编辑，贴入以下代码保存（记得核对你的 WSL 用户名）：

```bat
@echo off
:: 设置字符集为 UTF-8，防止中文乱码
chcp 65001 >nul
title KOReader 笔记极速同步引擎
color 0A

echo ===================================================
echo     🚀 正在唤醒 WSL 执行 KOReader 笔记同步...
echo ===================================================
echo.

:: 核心命令：调用 WSL 里的 yang 用户执行脚本
wsl -u yang bash -c "/home/yang/sync_notes.sh"

:: 智能判断环节：检查 WSL 脚本的返回值
if %ERRORLEVEL% EQU 0 (
    echo.
    echo ===================================================
    echo     ✅ 远端发布成功！窗口将在 2 秒后自动关闭...
    echo ===================================================
    :: 倒计时 2 秒后自动退出
    timeout /t 2 >nul
    exit
) else (
    echo.
    :: 失败时把字体变成红色警告
    color 0C
    echo ===================================================
    echo     ❌ 同步似乎遇到了问题，请检查上方的报错信息。
    echo ===================================================
    :: 只有失败时才会暂停，等你排查问题
    pause
)

```

**如果WSL用的是root**

```bat
@echo off
:: 设置字符集为 UTF-8，防止中文乱码
chcp 65001 >nul
title KOReader 笔记极速同步引擎
color 0A

echo ===================================================
echo     🚀 正在唤醒 WSL 执行 KOReader 笔记同步...
echo ===================================================
echo.

:: 👇 核心修改：身份和路径必须统一，全部使用 root
wsl -u root bash -c "/root/sync_notes.sh"

:: 智能判断环节：检查 WSL 脚本的返回值
if %ERRORLEVEL% EQU 0 (
    echo.
    echo ===================================================
    echo     ✅ 远端发布成功！窗口将在 2 秒后自动关闭...
    echo ===================================================
    :: 倒计时 2 秒后自动退出
    timeout /t 2 >nul
    exit
) else (
    echo.
    :: 失败时把字体变成红色警告
    color 0C
    echo ===================================================
    echo     ❌ 同步似乎遇到了问题，请检查上方的报错信息。
    echo ===================================================
   
    :: 只有失败时才会暂停，等你排查问题
    pause
)
```

**最终体验**：现在你看完书，只需在桌面上双击这个图标。一个极客风的黑绿窗口瞬间弹出，行云流水般跑完同步指令，然后在你默念“一、二”后，乖乖地自动消失。

至此，这套坚如磐石、绝对幂等、涵盖手机与 PC 双平台的**真·极客闭环系统**已经完全确立。拿起设备安心阅读吧，剩下的繁杂代码，就交给服务器的齿轮去默默运转！

<a id="阶段八koreader-语音朗读插件audiobook-read-along"></a>

<a id="阶段八koreader-语音朗读安卓与-windows"></a>

## 阶段八：KOReader 语音朗读（安卓、Kindle 与 Windows）

在安卓手机上直接听书选 **方案 A**。用 Kindle 看书、手机播放声音选 **方案 B**。在 Windows 11 上使用 WSL2 选 **方案 C**。

还没安装 KOReader？[KOReader 官网](https://koreader.rocks/) · [GitHub 备用下载](https://github.com/koreader/koreader/releases/latest)。安卓设备选择匹配处理器架构的 APK，WSL Ubuntu 用户按方案 C 安装 Linux 桌面版。

| 方案 | 安装包 | GitHub 备用下载 |
| --- | --- | --- |
| [A · 安卓轻读](#方案-a安卓轻读) | [轻读 v0.8](/downloads/qingdu-native-v0.8.zip) | [安卓插件](https://raw.githubusercontent.com/iwyang/iwyang.github.io/refs/heads/develop/static/downloads/qingdu-native-v0.8.zip) |
| [B · Kindle 联动](#kindle-tts) | [助手 v0.1.10](/downloads/Qingdu-Link-0.1.10.apk) · [插件 v0.4.2](/downloads/qdkindle-apk-v0.4.2.zip) | [手机 APK](https://raw.githubusercontent.com/iwyang/iwyang.github.io/refs/heads/develop/static/downloads/Qingdu-Link-0.1.10.apk) · [Kindle 插件](https://raw.githubusercontent.com/iwyang/iwyang.github.io/refs/heads/develop/static/downloads/qdkindle-apk-v0.4.2.zip) |
| [C · Windows 11 / WSL2](#方案-cwindows-11--wsl2-ubuntulinux-桌面版-koreader) | [WSL 语音朗读 v1.4](/downloads/wsltts-v1.4.zip) | [WSL 插件](https://raw.githubusercontent.com/iwyang/iwyang.github.io/refs/heads/develop/static/downloads/wsltts-v1.4.zip) |

[下载三端合集](/downloads/Qingdu-continuous-0.8-0.4.2-0.1.10-1.4.zip) · [GitHub 备用下载](https://raw.githubusercontent.com/iwyang/iwyang.github.io/refs/heads/develop/static/downloads/Qingdu-continuous-0.8-0.4.2-0.1.10-1.4.zip)。合集包含三个插件 ZIP 和一个手机 APK。先解压合集，再按设备选择对应文件，单独下载过的文件不用重复安装。

#### 跨页整句朗读

打开可重排的 EPUB，切换到**分页模式**，选择 **连续朗读（自动翻页）**。如果一句话在页尾还没说完，插件会把下一屏的后半句一起合成，播放时翻页并切换高亮。翻页时机按播放进度和文字长度估算，可能稍早或稍晚。页末恰好是句末时，仍有自然停顿。

单页和双页都支持这项功能。遇到空白页、隐藏阅读流、超长段落或无法提取的文字，仍可能分段。选择 **仅读本屏** 会在当前屏结束时停止。

#### 三端通用的 Edge TTS 设置

打开底栏齿轮或朗读菜单。Kindle 用户在阅读器上调整，手机助手负责合成和播放。

| 设置 | 默认值 | 调整建议 |
| --- | --- | --- |
| 启动缓冲 | 首句就绪即播 | 首句合成好就播放。开头常卡顿时，可选含首句的 2～5 句，最多额外等 3 秒。 |
| Edge 预读 | 4 句 | 可选 0～10 句。设为 0 可关闭后台预读。 |
| 并发合成 | 2 路 | 可选 2、3、4 路。遇到服务限流时，先用 2 路。 |
| 网络协议 | 自动 | 直连不稳时，可分别试优先 IPv4 和优先 IPv6。 |
| 弱网优化 | 开启 | 对部分临时错误提前重试，遇到 HTTP 503 时延长重试间隔。 |

**预读 4 句**指播放当前句时，后台尽量准备后面 4 句。下一句准备好就能接着播放，无需等满 4 句。开头很快、读到中途偶尔停顿时，先把预读调到 6 句。当前句合成失败后最多自动重试 4 次，仍失败时停在该句，点 ▶ 重试。

升级后如果仍显示旧值，例如预读 2 句，可点 **恢复朗读网络默认设置**。这只重置上表五项，保留音色、语速和阅读位置。

> Edge TTS 需要联网，选区或当前整句和最多 10 句预读内容会发送给微软。即使预读设为 0，跨页的当前句也可能包含下一屏的文字。阅读私密内容时，请使用已确认离线的语音引擎。

### 方案 A：安卓轻读

[下载安卓轻读 v0.8](/downloads/qingdu-native-v0.8.zip) · [GitHub 备用下载](https://raw.githubusercontent.com/iwyang/iwyang.github.io/refs/heads/develop/static/downloads/qingdu-native-v0.8.zip)

适用于 Android 8.0 及以上的手机。插件可以直接连接微软语音服务，也可以调用安卓系统语音。

#### 1. 安装或升级

1. 完全退出 KOReader。升级前先把旧的 `qingdu.koplugin` 文件夹移到 `plugins` 目录外备份。
2. 解压 **`qingdu-native-v0.8.zip`**，将里面的 `qingdu.koplugin` 整个复制到 KOReader 数据目录的 `plugins` 下。按默认路径安装后，检查这三个文件是否在同一层。

```text
/sdcard/koreader/plugins/qingdu.koplugin/main.lua
/sdcard/koreader/plugins/qingdu.koplugin/bridge.lua
/sdcard/koreader/plugins/qingdu.koplugin/reader.dex
```


#### 2. 选择微软音色并试听

1. 重新打开 KOReader，进入一本有可选文字的 EPUB。打开 **工具 → 轻读 · 语音朗读 → 朗读引擎**，选择 **Edge TTS 原生（文本发送至微软）**。首次安装默认是安卓系统语音。
2. 在 **Edge 音色** 中选择晓晓、晓伊、云扬或云希，点 **测试中文语音**。建议先试晓晓，语速设为 `-1`，句间停顿选“无”。
3. 在底栏齿轮确认 **启动缓冲 → 首句就绪即播**、**Edge 预读 → 4 句**。首次播放仍需等待微软返回首句音频。

#### 3. 连续朗读、暂停和续读

使用**分页模式**，开启 **逐句高亮**，关闭 **单句循环**。点 **连续朗读（自动翻页）** 从当前屏开始，也可以长按正文选 **从这句连续读**。单页和双页都支持跨页整句朗读。想在当前屏结束时停止，选择 **仅读本屏**。

底栏中间显示「朗读中 1/8」或「已暂停 1/8」，表示当前句序号和本屏总句数。底部播放栏可以切换上一句和下一句。暂停后点 **▶** 继续，点中间的进度文字不会恢复播放。齿轮菜单可调语速、音量和睡眠定时。下次打开同一本书，可选 **从上次朗读位置继续**。


#### 4. 原生版排错与回退

| 现象 | 处理方法 |
| --- | --- |
| 提示安卓接口不可用 | 检查 `reader.dex`、`bridge.lua` 和 `main.lua` 是否来自同一个原生版压缩包，使用支持 JNI 的安卓 KOReader。 |
| 在线合成失败或服务拒绝请求 | 确认 KOReader 可以联网，开启手机自动日期与时间。点播放重试，或切到安卓系统语音对比。 |
| 有高亮但没有声音 | 检查媒体音量和蓝牙输出，分别用两个引擎执行“测试中文语音”。 |

如需回退，完全退出 KOReader，移出新版目录，放回旧版备份。

<a id="kindle-tts"></a>

### 方案 B：Kindle 看书，安卓手机朗读

Kindle 没有扬声器，也可以边看边听。Kindle 上的 KOReader 负责逐句高亮和自动翻页，安卓手机用 Edge TTS 合成语音，通过手机扬声器或蓝牙耳机播放。**只需在 Kindle 上打开书，手机不用再导入一份。**

本文以刷入 CrackDroid 的 Kindle 为例。Kindle 需能运行 KOReader 并连接 Wi-Fi。手机需要 Android 8.0 或更高版本。

#### 1. 两台设备分别安装

| 设备 | 下载 | 安装方法 |
| --- | --- | --- |
| 安卓手机 | [轻读助手 v0.1.10（APK）](/downloads/Qingdu-Link-0.1.10.apk) · [GitHub 备用下载](https://raw.githubusercontent.com/iwyang/iwyang.github.io/refs/heads/develop/static/downloads/Qingdu-Link-0.1.10.apk) | 安装后打开「轻读助手」 |
| Kindle | [轻读 · Kindle 联动 v0.4.2（ZIP）](/downloads/qdkindle-apk-v0.4.2.zip) · [GitHub 备用下载](https://raw.githubusercontent.com/iwyang/iwyang.github.io/refs/heads/develop/static/downloads/qdkindle-apk-v0.4.2.zip) | 完全退出 KOReader，解压后把整个 `qdkindle.koplugin` 文件夹放进 KOReader 数据目录的 `plugins` 下 |

先在手机上安装或覆盖升级轻读助手 v0.1.10，再更新 Kindle 插件。手机会把播放进度回传给 Kindle，供翻页和高亮使用。

CrackDroid 上的常见路径为 `/sdcard/koreader/plugins/qdkindle.koplugin/main.lua`。升级前先把旧插件移到 `plugins` 目录外备份。重新打开 KOReader 和一本有文字的 EPUB，切换到**分页模式**。

#### 2. 连接同一 Wi-Fi 或使用手机热点

- **家里有路由器**，让手机和 Kindle 接入同一个可信 Wi-Fi，避开开启了设备隔离的访客网络。
- **外出用手机热点**，打开手机移动数据和个人热点，再让 Kindle 连上这个热点。老款 Kindle 搜不到热点时，试试 2.4 GHz 频段和 WPA2 加密。Edge TTS 在线合成会消耗手机流量。

连好网络后，在手机轻读助手点 **启动朗读服务**。两种连接方式都直接看助手显示的**手机局域网地址**和 **8 位配对码**，无需查询网关。助手会过滤常见的 VPN 虚拟网卡和移动数据接口。若仍显示多个地址，选与 Kindle 同一网络的 Wi-Fi 或热点地址，避开 VPN 虚拟网卡地址。

#### 3. 配对后自动开始朗读

在 Kindle 的书籍页面打开 **工具 → 轻读 · Kindle 联动 → 连接手机**。将助手显示的地址和配对码填在同一行，中间留一个半角空格。例如地址为 `192.168.1.4`，配对码为 `01234567`，就输入以下内容。

```text
192.168.1.4 01234567
```

请换成手机上实际显示的两项，保留配对码开头的零。点 **连接并朗读**，听到“你好，手机已连接”后，插件会自动从当前屏第一句开始读，无需再点播放。

#### 4. 控制朗读与排查中断

- **暂停和继续**。朗读时点 Kindle 底栏的 Ⅱ 暂停，暂停后点 ▶ 继续。手机上暂停或继续，Kindle 会同步更新。若在 Kindle 上暂停，请在 Kindle 上继续。
- **暂停后断线**。底栏继续显示「已暂停」和句子进度。点 ▶ 继续朗读，插件会在需要时自动重连。重连成功后从当前句开头重读。恢复失败时会显示错误提示，并保留底栏和朗读位置。若提示连接被占用，稍后再点 ▶。手机地址或配对码有变化时，请重新进入「连接手机」配对。
- **选句与翻页**。用底栏左右按钮切换上一句和下一句。读完当前屏会自动翻页。
- **跨页朗读**。在 Kindle 上选「连续朗读（自动翻页）」。若整句话读完后才翻页，请检查手机助手和 Kindle 插件是否都已更新。
- **连接不上**。切换热点或 Wi-Fi 后，重新查看助手显示的地址。重启朗读服务会更换配对码。使用 VPN 时，确保局域网地址直连。
- **能连接但朗读卡顿**。先检查手机联网情况。已使用 v2rayNG 的读者可在轻读助手选择「Edge 代理 → 跟随系统 / VPN」，确保轻读助手在代理范围内。Kindle 仍填助手显示的局域网地址。
- **手机锁屏后中断**。允许轻读助手后台运行和联网，保持 Kindle 的 Wi-Fi 连接。Kindle 深度休眠可能断网。听完在 Kindle 点 ×，再在手机点「停止朗读服务」。

> 配对码和正文在局域网内以明文传输，请只在可信网络使用。Edge TTS 会将朗读和预读的文字发送给微软合成。

<a id="方案-dwindows-11--wsl2-ubuntulinux-桌面版-koreader"></a>
<a id="方案-bwindows-11--wsl2-ubuntulinux-桌面版-koreader"></a>

### 方案 C：Windows 11 / WSL2 Ubuntu（Linux 桌面版 KOReader）

在 Windows 11 上用 WSL2 运行 Linux 桌面版 KOReader，可以安装 **WSL 语音朗读（wsltts.koplugin）**。这里使用独立的 `wsltts.koplugin`，无需安装安卓轻读，也不依赖 VPS 或笔记同步。

| 朗读引擎 | 适用场景 | 准备工作 |
| --- | --- | --- |
| Windows 离线（默认） | 断网阅读、私密文档 | Windows 安装可供 System.Speech 调用的中文语音 |
| Edge TTS 在线 | 小说听书、切换中文音色 | 在 Ubuntu 安装依赖，朗读时保持联网 |

> Edge TTS 会将选中文字或当前句及预加载的后续最多十句发送给微软合成语音，连续朗读时可能包含下一屏开头。私密内容建议用 Windows 离线模式。

#### 1. 把插件装到正确的目录

[下载 WSL 语音朗读插件（wsltts-v1.4.zip）](/downloads/wsltts-v1.4.zip) · [GitHub 备用下载](https://raw.githubusercontent.com/iwyang/iwyang.github.io/refs/heads/develop/static/downloads/wsltts-v1.4.zip)

先退出 KOReader。以下命令都在 **Windows PowerShell** 里执行，假设发行版名为 `Ubuntu`，默认用户就是平时启动 KOReader 的用户。先确认发行版、用户名和主目录。

```powershell
wsl -l -v
wsl -d Ubuntu -- bash -lc 'whoami && echo "$HOME"'
```

如果显示的是 `root`，而你平时用 `yang` 运行 KOReader，请把后续命令中的 `-d Ubuntu --` 换成 `-d Ubuntu -u yang --`。按实际用户名替换 `yang`，发行版名称也以列表为准。

创建插件目录并用 Windows 资源管理器打开它。

```powershell
wsl -d Ubuntu -- bash -lc 'mkdir -p ~/.config/koreader/plugins && cd ~/.config/koreader/plugins && explorer.exe .'
```

解压下载的 ZIP，把里面的 **`wsltts.koplugin` 整个文件夹**复制到刚打开的目录。升级时覆盖同名文件。若资源管理器没有弹出，也可以在地址栏输入 `\\wsl.localhost\Ubuntu\home\yang\.config\koreader\plugins`，按实际主目录修改路径。

检查文件是否齐全，避免多套一层文件夹。

```powershell
wsl -d Ubuntu -- bash -lc 'cd ~/.config/koreader/plugins/wsltts.koplugin && ls main.lua _meta.lua edge.py winplayer.py install-edge.sh long-test.sh river.txt'
```

#### 2. 先试离线朗读

重启 KOReader，打开一本有文字的 EPUB，进入 **工具 → WSL 语音朗读 → 测试中文语音**。默认使用 Windows 离线语音。只需要离线朗读的读者可以直接跳到第 4 步。

如果菜单里找不到插件，先检查上一步的文件路径，再到插件管理中确认已启用。若提示没有中文语音，在 PowerShell 中查看 Windows 实际能提供给插件的声音。

```powershell
Add-Type -AssemblyName System.Speech
$tts = New-Object System.Speech.Synthesis.SpeechSynthesizer
$tts.GetInstalledVoices() | ForEach-Object { $_.VoiceInfo.Name, $_.VoiceInfo.Culture.Name }
$tts.Dispose()
```

如果列表里没有中文语音，请在 Windows 设置中安装中文语音组件。部分讲述人自然语音无法通过 System.Speech 调用。

#### 3. 安装 Edge TTS 并试听

在 **PowerShell** 整行执行下列命令。提示输入密码时，填 Ubuntu 用户的密码，输入过程中屏幕不会显示字符。

```powershell
wsl -d Ubuntu -- bash -lc 'sudo apt update && sudo apt install -y python3-venv libpulse0 && cd ~/.config/koreader/plugins/wsltts.koplugin && bash install-edge.sh'
```

脚本在 `~/.local/share/wsltts/venv` 创建独立 Python 环境，安装依赖后用晓晓朗读一句测试语音。听到声音后，在书中打开 **工具 → WSL 语音朗读 → 朗读引擎 → Edge TTS**，再从 **Edge 音色** 选择晓晓、晓伊、云希或云扬。建议先用默认语速、句间停顿选“无”，觉得快再把语速调到 `-1`。

#### 4. 开始听书，逐句高亮并自动翻页

用可重排的 EPUB，阅读模式设为**分页**。选择 **连续朗读（自动翻页）**，先听到下一页确认衔接正常。双页模式按阅读顺序朗读。遇到跨页的长句，插件会在播放时翻页。选择 **仅读本屏** 则会在这一屏结束时停止。

- 使用 Edge TTS 时，可从底栏齿轮调整上表五项设置。Windows 离线语音如果不提供播放进度，可能在整句读完后才翻页。
- 底栏中间显示「朗读中 1/8」或「已暂停 1/8」，表示当前句序号和本屏总句数。底部播放栏可切换上一句、暂停或继续、下一句。暂停后要点 **▶** 才能继续，点中间的状态文字和句数不会恢复播放。
- 齿轮菜单可以调整音色、语速、音量、逐句高亮、单句循环和睡眠定时。切换引擎后需重新开始朗读。
- 下次打开同一本书，可选 **从上次朗读位置继续**。扫描版 PDF 没有可直接提取的正文，不能按上述方式逐句朗读。

#### 5. 长文卡顿、重复朗读或没有声音怎么办？

先退出 KOReader，运行随包附带的长文测试。脚本使用晓晓朗读 31 句示例文字，不读取书库。默认参数为预读 4 句、首句就绪即播、并发 2 路、协议自动、弱网优化开启。脚本独立于阅读器设置。要比较预读 6 句的效果，把命令里的 `bash long-test.sh` 换成 `bash long-test.sh 6`。

```powershell
wsl -d Ubuntu -- bash -lc 'cd ~/.config/koreader/plugins/wsltts.koplugin && bash long-test.sh'
```

开头显示 **Windows 原生**，表示由 Windows 默认音频设备播放，当前句使用临时音频文件，正常结束后清除。显示 **SDL / WSLg**，表示音频走 Linux 通道。看末尾汇总时，把首句等待和句间等待分开比较。首句等待反映起读速度，句间累计等待、最长等待和超过 1 秒的次数反映后续流畅度。

| 现象 | 处理方法 |
| --- | --- |
| PowerShell 提示找不到 `sudo` | 复制第 3 步的完整命令，保留开头的 `wsl -d Ubuntu --`。 |
| 提示缺少 `libpulse.so.0` 或 Python 依赖 | 重新执行第 3 步，确认 `libpulse0` 和 `python3-venv` 已装到同一个 Ubuntu 发行版。 |
| 提示 `long-test.sh: No such file or directory` | 回到第 1 步核对插件目录、用户和文件列表。旧版可能没有测试脚本，重新下载完整包覆盖。 |
| 等待时间长，提示在线合成失败 | 检查 WSL 网络，点播放重试当前句。也可切换 Windows 离线模式对比。 |
| 等待接近 0 秒，句内仍断断续续 | 检查 Windows 音量混合器与默认输出设备，再用下方命令对比 WSLg。 |
| 总在重复同一句 | 先关闭单句循环。新版播放超时会暂停，点播放才会重试该句。 |

如果默认测试显示“Windows 原生”，可再执行一次以下命令，临时改走 WSLg，比较同一段音频的表现。这个设置只影响本次测试。

```powershell
wsl -d Ubuntu -- bash -lc 'cd ~/.config/koreader/plugins/wsltts.koplugin && WSLTTS_OUTPUT=pulse bash long-test.sh'
```

---

## 附录：两套护眼样式 CSS 代码

建议在 `styletweaks` 目录下新建两个独立的文件，方便日夜自由切换。

### 方案 1：日间练习本/豆沙绿（浅色护眼）

新建文件：`eye_care_green.css`

```css
html, body {
    background-color: #C7EDCC !important; /* 经典豆沙绿 / 练习本护眼底色 */
    color: #1A1A1A !important;            /* 深灰正文字体，保持阅读对比度 */
}
```

*备选浅色系*：

- 清新浅绿：`#CCE8CF`
- 羊皮纸暖绿：`#D8E5D8`

### 方案 2：夜间暗绿护眼（深色护眼）

新建文件：`dark_green_mode.css`

```css
html, body {
    background-color: #1B3320 !important; /* 深绿护眼底色，柔和不刺眼 */
    color: #D8E6DC !important;            /* 柔和浅绿灰字体，不刺目 */
}
```


## 附录：win10 无法使用镜像网络模式

win10 lstc2021无法使用镜像网络模式，解决方法：

1.Windows 代理软件开启"允许局域网连接"

2.WSL2 会动态分配一个网关 IP，通过它访问宿主机：

```bash
# 获取宿主机 IP
export HOST_IP=$(cat /etc/resolv.conf | grep nameserver | awk '{print $2}')

# 设置代理
export http_proxy="http://$HOST_IP:10810"
export https_proxy="http://$HOST_IP:10810"
export all_proxy="socks5://$HOST_IP:10810"

echo "宿主机 IP: $HOST_IP"
```

3.写入 `~/.bashrc` 永久生效：

```bash
cat >> ~/.bashrc << 'EOF'

# WSL2 代理设置
export HOST_IP=$(cat /etc/resolv.conf | grep nameserver | awk '{print $2}')
export http_proxy="http://$HOST_IP:10810"
export https_proxy="http://$HOST_IP:10810"
export all_proxy="socks5://$HOST_IP:10810"
EOF

source ~/.bashrc
```

4.验证是否成功，运行以下命令查看返回的头信息：

```bash
curl -I https://www.google.com
```

如果返回 `HTTP/2 200`，恭喜你，代理已经打通了！

**PS：win11 23h2与win10 lstc2021所占内存差不多，并且wsl2在win11更为流畅。**

## 附录：WSL 安装与初始化常见问题排查总结
## WSL 安装与初始化常见问题排查总结

在 Windows 11 (23H2) 系统中安装 WSL 及 Ubuntu 时，主要会遇到**下载进度卡在 0.0%** 和 **WSL 2 内核缺失报错 (`0x800701bc`)** 两个核心问题。以下是完整的排查与解决方法：

---

### 问题一：执行 `wsl --install` 或更新时卡在 `0.0%`

* **原因分析**：由于网络环境限制，命令行默认调用的 Microsoft Store（微软应用商店）或微软服务器下载通道被阻断，导致无法获取安装包或内核。
* **解决方法**：采用**离线安装**与**指定下载通道**的方式绕过限制。
  1. **手动下载离线包**：
     * **Ubuntu 22.04 LTS 官方离线直链**：[https://aka.ms/wslubuntu2204](https://aka.ms/wslubuntu2204)（浏览器点击即可直接下载 `AppxBundle` 安装包）
  2. **使用 PowerShell 本地导入**：
     将下载好的文件重命名并放入根目录（例如 `C:\ubuntu.appx`），以管理员身份运行 PowerShell 执行命令：
     ```powershell
     Add-AppxPackage C:\ubuntu.appx
     ```
  3. **使用网页通道更新（若需在线更新）**：
     通过官方指定的网页通道参数强制拉取：
     ```powershell
     wsl --update --web-download
     ```

---

### 问题二：启动 Ubuntu 时报 `WslRegisterDistribution failed with error: 0x800701bc`

* **原因分析**：系统底层的 WSL 2 Linux 内核缺失、版本过旧或未被系统正确加载。
* **解决方法**：正确启用系统底层功能并更新内核组件。
  1. **开启 Windows 必要功能**：
     以管理员身份运行 PowerShell，手动开启子系统与虚拟机平台支持：
     ```powershell
     dism.exe /online /enable-feature /featurename:Microsoft-Windows-Subsystem-Linux /all /norestart
     dism.exe /online /enable-feature /featurename:VirtualMachinePlatform /all /norestart
     ```
  2. **更新 WSL 核心组件**：
     运行以下命令让系统自动匹配并更新内核：
     ```powershell
     wsl --update
     ```
  3. **重启电脑**：
     完成上述操作后，**务必重启一次计算机**以加载内核驱动。
  4. **初始化 Ubuntu**：
     重启完成，再次打开开始菜单中的 Ubuntu，即可正常进入并设置 Linux 的用户名和密码。
