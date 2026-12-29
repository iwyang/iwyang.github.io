---
title: "KOReader 笔记 (安卓+Win11) 无缝自动发布至 Hugo 博客"
slug: "koreader-sync-ultimate-guide"
description: "把安卓或 Win11 上的 KOReader 批注同步到 VPS，自动拆分为 Hugo 读书笔记，再通过 GitHub Actions 发布，附同步排错记录。"
date: 2026-02-28T19:00:00+08:00
lastmod: 2026-03-05T20:00:00+08:00
draft: false
toc: true
weight: false
image: ""
categories: ["技术"]
tags: ["hugo", "KOReader"]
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

想在安卓手机上直接听书、不想运行后台服务，可以先试 **方案 B**。已经用惯 Termux 的读者可以继续用 **方案 A**。想在 Kindle 上看书、用安卓手机听书，选 **方案 C**。Windows 11 上使用 WSL2 的读者请看 **方案 D**。

| 方案 | Edge TTS 如何启动 | 下载 |
| --- | --- | --- |
| [A · 安卓 Termux 版](#方案-a安卓轻读termux-版) | 在 Termux 输入 `qd`，保持会话运行 | [轻读 v0.1.1](/downloads/qingdu-termux-v0.1.1.zip) |
| [B · 安卓免 Termux 版](#方案-b安卓轻读免-termux-版) | 在 KOReader 内直接选择原生引擎 | [轻读 v0.3 测试版](/downloads/qingdu-native-v0.3.zip) |
| [C · Kindle 与安卓手机联动](#kindle-tts) | 手机启动轻读助手，Kindle 配对后自动朗读 | [手机 APK](/downloads/Qingdu-Link-0.1.5.apk) · [Kindle 插件](/downloads/qdkindle-apk-v0.1.7.zip) |
| [D · Windows 11 / WSL2](#方案-dwindows-11--wsl2-ubuntulinux-桌面版-koreader) | 在 Ubuntu 安装依赖后，从 KOReader 启动 | [WSL 语音朗读](/downloads/wsltts.zip) |

**安卓 A、B 二选一。** 两版均适用于 Android 8.0 及以上，插件目录都叫 `qingdu.koplugin`。两版都能选择安卓系统语音，也都默认开启了[锁屏和后台继续朗读](#安卓锁屏朗读)。

**已有旧版的读者**，先完全退出 KOReader。如果 Termux 正在运行轻读，按 `Ctrl+C` 停止服务。把旧的 `qingdu.koplugin` 移到 `plugins` 目录外备份，再把新版文件夹放回原处。不要把两个版本的文件混在一起。

> 四种方案使用 Edge TTS 时都要联网。插件会将选区或当前句及最多四句预读内容发送给微软合成，预读可能跨页。朗读私密文档时，请选择已确认离线的语音引擎。

<a id="方案-aandroid-手机安装与中文神经语音"></a>
<a id="方案-c安卓轻读--edge-tts"></a>
<a id="方案-b安卓轻读--edge-tts"></a>

### 方案 A：安卓轻读（Termux 版）

Termux 在手机上运行 Python 语音服务，KOReader 负责播放、逐句高亮和翻页。服务只监听本机的 `127.0.0.1:18759`，其他本机应用也可访问。不再听书时，可以在 Termux 中按 `Ctrl+C` 停止服务。

#### 1. 安装轻读 Termux 版

[下载轻读 Termux 版 v0.1.1](/downloads/qingdu-termux-v0.1.1.zip) · [GitHub 备用下载](https://github.com/iwyang/iwyang.github.io/raw/refs/heads/develop/static/downloads/qingdu-termux-v0.1.1.zip)

适用于 Android 8.0 及以上。完全退出 KOReader，解压 ZIP，把整个 `qingdu.koplugin` 文件夹复制到 KOReader 数据目录的 `plugins` 下。按默认目录安装后，应能直接找到以下文件。

```text
/sdcard/koreader/plugins/qingdu.koplugin/main.lua
/sdcard/koreader/plugins/qingdu.koplugin/reader.dex
/sdcard/koreader/plugins/qingdu.koplugin/start.sh
```

重启 KOReader，打开 EPUB，进入 **工具 → 轻读 · 语音朗读 → 测试中文语音**。首次安装默认试听安卓系统语音。只用系统语音可以跳过 Termux。若使用自定义数据目录，请同步修改下文命令中的路径。

#### 2. 安装 Termux 并授权

在手机上安装 [Termux（F-Droid）](https://f-droid.org/packages/com.termux/)。如遇 502，可从 [Termux 官方 GitHub 发布页](https://github.com/termux/termux-app/releases/latest) 下载 APK，多数安卓手机选 `arm64-v8a`，不确定时选 `universal`。已安装 Termux 的用户请沿用原安装渠道。

打开手机上的 Termux，执行以下命令，按提示允许访问文件。

```bash
termux-setup-storage
```

授权完成后更新软件包列表。

```bash
pkg update
```

如果更新时询问是否替换 `openssl.cnf`，希望保留原配置时，在显示 `[default=N]` 的提示处直接回车即可。

#### 3. 设置快捷命令，以后只输入 qd

**已经能启动轻读的用户可以直接从这一步开始。** 如果当前窗口正在运行轻读，先按 `Ctrl+C` 回到命令行。以下两行在 Termux 默认的 Bash 中只需执行一次。

```bash
echo "alias qd='bash /sdcard/koreader/plugins/qingdu.koplugin/start.sh'" >> ~/.bashrc
source ~/.bashrc
```

现在输入两个字母并回车。

```bash
qd
```

首次启动会安装 Python 和相关依赖。看到下面这行提示，说明手机上的合成服务已经启动。

```text
轻读已启动，切回 KOReader 即可。按 Ctrl+C 退出。
```

**保持 Termux 会话运行，直接切回 KOReader。** 需要停止服务时再按 `Ctrl+C`。快捷命令在手机重启后仍然有效，但服务不会自动启动。重启手机或 Termux 被系统关闭后，打开 Termux 输入 `qd` 即可，无需重新安装。

#### 4. 选择音色并连续朗读

1. 打开一本有可选文字的 EPUB，使用分页模式。进入 **工具 → 轻读 · 语音朗读 → 朗读引擎**，选择 **Edge TTS**。
2. 在 **Edge 音色** 中选择晓晓、云希、云扬或晓伊，点 **测试中文语音**。可以先试晓晓，语速设为 `-1`，句间停顿选“无”。
3. 开启 **逐句高亮**，关闭 **单句循环**，点 **连续朗读（自动翻页）**。也可以长按正文，选择 **从这句连续读**。
4. 底部播放栏可切换上一句、暂停、继续和下一句。暂停后点 **▶** 恢复，点中间的句数不会恢复。再次打开同一本书时，可选 **从上次朗读位置继续**。

**想锁屏听书**，先保持 `qd` 所在的会话运行，按[安卓锁屏朗读](#安卓锁屏朗读)设置 KOReader 和 Termux 的后台权限。升级后只要插件路径没变，原来的 `qd` 仍然有效。

#### 5. 常见问题

| 遇到的情况 | 处理方法 |
| --- | --- |
| 输入 `qd` 提示 `command not found` | 在 Bash 中执行 `source ~/.bashrc`，再用 `alias qd` 检查路径。如果用的是 Zsh，将同一条别名写入 `~/.zshrc` 并重新加载。 |
| 提示找不到 `start.sh` | 检查存储权限、插件目录和解压层级，确认没有多套一层文件夹。 |
| 下载依赖时显示 `Retrying` | 先等自动重试。若最终失败，切换网络后重新输入 `qd`。 |
| 显示“轻读已启动”，声音还是原来的系统音色 | 在轻读菜单中切换到 Edge TTS，再点“测试中文语音”。启动服务不会自动更换引擎。 |
| 读到一半停止 | 切回 Termux 检查服务是否还在运行。若已退出，输入 `qd`，回到书中点播放重试。必要时允许 Termux 后台运行，并检查网络连接。 |

### 方案 B：安卓轻读（免 Termux 版）

[下载轻读原生版 v0.3 测试包](/downloads/qingdu-native-v0.3.zip) · [GitHub 备用下载](https://github.com/iwyang/iwyang.github.io/raw/refs/heads/develop/static/downloads/qingdu-native-v0.3.zip)

这个版本由 KOReader 插件直接连接微软语音服务。无需安装 Termux、Python 或额外的 APK。手机重启后，打开 KOReader 就能使用，不用输入 `qd`。

#### 1. 首次安装、升级或从方案 A 切换

1. 完全退出 KOReader。已安装轻读的读者先按上文备份旧版。从方案 A 切换时可以保留 Termux，方便回退。
2. 解压 **`qingdu-native-v0.3.zip`**，将里面的 `qingdu.koplugin` 整个复制到 KOReader 数据目录的 `plugins` 下。按默认路径安装后，检查这三个文件是否在同一层。

```text
/sdcard/koreader/plugins/qingdu.koplugin/main.lua
/sdcard/koreader/plugins/qingdu.koplugin/bridge.lua
/sdcard/koreader/plugins/qingdu.koplugin/reader.dex
```

原生版没有 `start.sh` 或 `server.py`。切换版本可沿用原先的朗读设置和书内位置。

#### 2. 选择微软音色并试听

1. 重新打开 KOReader，进入一本有可选文字的 EPUB。打开 **工具 → 轻读 · 语音朗读 → 朗读引擎**，选择 **Edge TTS 原生（文本发送至微软）**。首次安装默认是安卓系统语音。
2. 在 **Edge 音色** 中选择晓晓、晓伊、云扬或云希，点 **测试中文语音**。建议先试晓晓，语速设为 `-1`，句间停顿选“无”。
3. 在 **Edge 预读** 中选择关闭、1 句、2 句或 4 句。默认预读 4 句，可以提前合成下一屏开头的内容。遇到请求过于频繁的提示时，稍后再试，并把预读调到 1 句。

#### 3. 连续朗读、暂停和续读

使用**分页模式**，开启 **逐句高亮**，关闭 **单句循环**。点 **连续朗读（自动翻页）** 从当前屏开始，也可以长按正文选 **从这句连续读**。单双页模式都会读完本屏再翻页。想在当前屏结束时停止，选择 **仅读本屏**。

底部播放栏可以切换上一句和下一句。暂停后点 **▶** 继续，点中间的进度文字不会恢复播放。齿轮菜单可调语速、音量和睡眠定时。下次打开同一本书，可选 **从上次朗读位置继续**。

**想锁屏听书**，听到声音后短按电源键即可。若声音中断，按[安卓锁屏朗读](#安卓锁屏朗读)检查 KOReader 的后台权限。原生版无需启动 Termux。

#### 4. 原生版排错与回退

| 现象 | 处理方法 |
| --- | --- |
| 菜单仍提示需要 Termux | 确认下载的是原生版，检查插件是否套了两层目录。完全退出 KOReader 后再打开。 |
| 提示安卓接口不可用 | 检查 `reader.dex`、`bridge.lua` 和 `main.lua` 是否来自同一个原生版压缩包，使用支持 JNI 的安卓 KOReader。 |
| 在线合成失败或服务拒绝请求 | 确认 KOReader 可以联网，开启手机自动日期与时间。点播放重试，或切到安卓系统语音对比。 |
| 有高亮但没有声音 | 检查媒体音量和蓝牙输出，分别用两个引擎执行“测试中文语音”。 |

原生版 v0.3 仍在测试中。四种音色已通过 Java 客户端在线合成和音频解码测试。如需回退，完全退出 KOReader，移出新版目录，放回旧版备份。回退到方案 A 并使用 Edge TTS 时，再到 Termux 输入 `qd`。

### 安卓锁屏朗读

方案 A 的 **v0.1.1** 和方案 B 的 **v0.3** 都改掉了旧版锁屏时主动暂停的行为。新版默认在锁屏或切换应用后继续朗读。想让声音跟着屏幕一起停，取消勾选下面的开关即可。

1. 打开一本能选中文字的 EPUB，使用分页模式。在 **工具 → 轻读 · 语音朗读** 中，确认已勾选 **锁屏和后台继续朗读**。
2. 选择 **连续朗读（自动翻页）**。想快速验证翻页，可以长按本页倒数第二句，选 **从这句连续读**。听到声音后，短按电源键锁屏。
3. 等读到下一页再解锁。开启 **逐句高亮** 时，高亮会跟到当前句。手动暂停后，解锁不会自动播放，点底栏的 **▶** 才会继续。睡前听书可以先设好 **睡眠定时**。

#### 锁屏后还是会停，怎么排查？

| 什么时候停 | 先检查什么 |
| --- | --- |
| 一按电源键就停 | 查看轻读菜单里有没有 **锁屏和后台继续朗读**，并确认已勾选。找不到开关时，检查新版插件的解压路径，完全退出再重启 KOReader。 |
| 读到这一屏末尾就停 | 确认选了 **连续朗读（自动翻页）**。选择 **仅读本屏** 会在本屏结束时停止。 |
| 黑屏几分钟后才停 | 点轻读菜单中的 **检查电池优化**。按提示在“全部应用”中找到 KOReader，选择“不优化”或“不限制”。有些手机还需在系统的应用管理里允许后台运行和后台联网。方案 A 使用 Edge TTS 时，Termux 也要这样设置。 |
| 只有 Edge TTS 会停 | 解锁后查看错误提示，检查网络。方案 A 还要确认 `qd` 仍在运行。可换用已安装离线语音包的系统引擎对比。 |

**仅方案 A 可选**：如果已允许后台运行，黑屏一段时间后仍会中断，可在 Termux 另开一个会话，输入 `termux-wake-lock` 让 CPU 在息屏时保持运行。这样会增加耗电，听完请手动执行 `termux-wake-unlock`。轻读的睡眠定时不会自动释放这个锁。

> 两版均在桌面 KOReader 中模拟了锁屏、解锁和播放完成事件，单页、双页各验证了 37 句的顺序和跨页。尚未做安卓真机长时间锁屏测试。轻读没有独立的安卓前台播放服务，系统深度休眠、断网或清理后台仍可能中断朗读。听书时请保留 KOReader 后台任务。如果应用已被关闭，重新打开书，选 **从上次朗读位置继续**。

<a id="kindle-tts"></a>

### 方案 C：Kindle 看书，安卓手机朗读（免 Termux）

Kindle 没有扬声器，也可以边看边听。Kindle 上的 KOReader 负责逐句高亮和自动翻页，安卓手机用 Edge TTS 合成语音，通过手机扬声器或蓝牙耳机播放。**只需在 Kindle 上打开书，手机不用再导入一份。**

本文以刷入 CrackDroid 的 Kindle 为例。Kindle 需能运行 KOReader 并连接 Wi-Fi。手机需要 Android 8.0 或更高版本。

#### 1. 两台设备分别安装

| 设备 | 下载 | 安装方法 |
| --- | --- | --- |
| 安卓手机 | [轻读助手 v0.1.5（APK）](/downloads/Qingdu-Link-0.1.5.apk) | 安装后打开「轻读助手」，无需安装 Termux |
| Kindle | [轻读 · Kindle 联动 v0.1.7（ZIP）](/downloads/qdkindle-apk-v0.1.7.zip) | 完全退出 KOReader，解压后把整个 `qdkindle.koplugin` 文件夹放进 KOReader 数据目录的 `plugins` 下 |

CrackDroid 上的常见路径为 `/sdcard/koreader/plugins/qdkindle.koplugin/main.lua`。升级前先把旧插件移到 `plugins` 目录外备份。重新打开 KOReader 和一本有文字的 EPUB，切换到**分页模式**。

#### 2. 连接同一 Wi-Fi 或使用手机热点

- **家里有路由器**，让手机和 Kindle 接入同一个可信 Wi-Fi，避开开启了设备隔离的访客网络。
- **外出用手机热点**，打开手机移动数据和个人热点，再让 Kindle 连上这个热点。老款 Kindle 搜不到热点时，试试 2.4 GHz 频段和 WPA2 加密。Edge TTS 在线合成会消耗手机流量。

连好网络后，在手机轻读助手点 **启动朗读服务**。两种连接方式都直接看助手显示的**手机局域网地址**和 **8 位配对码**，无需查询网关。若显示多个地址，选与 Kindle 同一网络的 Wi-Fi 或热点地址，避开 VPN 虚拟网卡地址。

#### 3. 配对后自动开始朗读

在 Kindle 的书籍页面打开 **工具 → 轻读 · Kindle 联动 → 连接手机**。将助手显示的地址和配对码填在同一行，中间留一个半角空格。例如地址为 `192.168.1.4`，配对码为 `01234567`，就输入以下内容。

```text
192.168.1.4 01234567
```

请换成手机上实际显示的两项，保留配对码开头的零。点 **连接并朗读**，听到“你好，手机已连接”后，插件会自动从当前屏第一句开始读，无需再点播放。

#### 4. 控制朗读与排查中断

- **暂停和继续**。朗读时点 Kindle 底栏的 Ⅱ 暂停，暂停后点 ▶ 继续。手机上暂停或继续，Kindle 会同步更新。若在 Kindle 上暂停，请在 Kindle 上继续。
- **选句与翻页**。用底栏左右按钮切换上一句和下一句。读完当前屏会自动翻页。Edge 模式预读后续四句，预读失败会在读到该句时重新合成。当前句合成失败最多重试四次，仍失败会显示错误码。
- **连接不上**。切换热点或 Wi-Fi 后，重新查看助手显示的地址。重启朗读服务会更换配对码。使用 VPN 时，确保局域网地址直连。
- **能连接但朗读卡顿**。先检查手机联网情况。已使用 v2rayNG 的读者可在轻读助手选择「Edge 代理 → 跟随系统 / VPN」，确保轻读助手在代理范围内。Kindle 仍填助手显示的局域网地址。
- **手机锁屏后中断**。允许轻读助手后台运行和联网，保持 Kindle 的 Wi-Fi 连接。Kindle 深度休眠可能断网。听完在 Kindle 点 ×，再在手机点「停止朗读服务」。

> 配对码和正文在局域网内以明文传输，请只在可信网络使用。Edge TTS 会将朗读和预读的文字发送给微软合成。

<a id="方案-cwindows-11--wsl2-ubuntulinux-桌面版-koreader"></a>
<a id="方案-bwindows-11--wsl2-ubuntulinux-桌面版-koreader"></a>

### 方案 D：Windows 11 / WSL2 Ubuntu（Linux 桌面版 KOReader）

在 Windows 11 上用 WSL2 运行 Linux 桌面版 KOReader，可以安装 **WSL 语音朗读（wsltts.koplugin）**。这里使用独立的 `wsltts.koplugin`，无需安装安卓轻读，也不依赖 VPS 或笔记同步。

| 朗读引擎 | 适用场景 | 准备工作 |
| --- | --- | --- |
| Windows 离线（默认） | 断网阅读、私密文档 | Windows 安装可供 System.Speech 调用的中文语音 |
| Edge TTS 在线 | 小说听书、切换中文音色 | 在 Ubuntu 安装依赖，朗读时保持联网 |

> Edge TTS 会将选中文字或当前句及预加载的后续最多四句发送给微软合成语音，连续朗读时可能包含下一屏开头。私密内容建议用 Windows 离线模式。

#### 1. 把插件装到正确的目录

[下载 WSL 语音朗读插件（wsltts.zip）](/downloads/wsltts.zip) · [GitHub 备用下载](https://github.com/iwyang/iwyang.github.io/raw/refs/heads/develop/static/downloads/wsltts.zip)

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

用可重排的 EPUB，阅读模式设为**分页**。选择 **连续朗读（自动翻页）**，先听到下一页确认衔接正常。双页模式会按阅读顺序读完本屏再翻页。选择 **仅读本屏** 则会在这一屏结束时停止。

- 底部播放栏可切换上一句、暂停或继续、下一句。暂停后要点 **▶** 才能继续，点中间的引擎名称和句数不会恢复播放。
- 齿轮菜单可以调整音色、语速、音量、逐句高亮、单句循环和睡眠定时。切换引擎后需重新开始朗读。
- 下次打开同一本书，可选 **从上次朗读位置继续**。扫描版 PDF 没有可直接提取的正文，不能按上述方式逐句朗读。

#### 5. 长文卡顿、重复朗读或没有声音怎么办？

先退出 KOReader，单独运行随包附带的长文测试。它会用晓晓朗读一篇约 500 字的示例文章，不读取你的书库。

```powershell
wsl -d Ubuntu -- bash -lc 'cd ~/.config/koreader/plugins/wsltts.koplugin && bash long-test.sh'
```

开头显示 **Windows 原生**，表示由 Windows 默认音频设备播放，当前句使用临时音频文件，正常结束后清除。显示 **SDL / WSLg**，表示音频走 Linux 通道。每句的“播放前等待”是上一句播放完成到下一句启动的间隔，不含音频内部的停顿。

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
