---
title: "一加9R刷Oxygen OS 16"
slug: "be0baed7"
description: ""
date: 2026-12-05T20:03:48+08:00
lastmod: 2026-12-05T20:03:48+08:00
draft: false
toc: true
weight: false
image: ""
categories: ["技术"]
tags: ["手机"]
---

 xda论坛上Oxygen OS 15下载链接没有了，问了几个AI，chatgp说4pad这个论坛上有，最终在telegram上找到了：[点击直达](https://t.me/bruce_roms)

下载地址：[点击直达](https://drive.google.com/drive/folders/1HUq9tw_nvpRluUUenerGhkU9kLae7ex8)

## 安装9008驱动和fastboot驱动

安装`9008驱动(推荐).exe`和`fastboot_driver_64.exe`

## 9008 线刷底包

1.从官方原厂 ROM 刷入，首次要刷该类底包

+ 解压 `9008.zip`，打开 `MSM download tool.exe`
+ 在 `Select others` 处选择目标 **ColorOS15** 配置，并**取消勾选 `sha256`**，然后点击 `Start`。  
+ 将手机**完全关机**，**只按住音量 `+` 和音量 `-`（不要按电源键）**，同时将手机连上电脑，进入9008模式，等待工具开始走进度条。

PS：每次进的都是fastboot模式，于是我使用[一加全能盒子10.2](https://yun.daxiaamu.com/files/%E4%B8%80%E5%8A%A0%E5%85%A8%E8%83%BD%E7%9B%92%E5%AD%90/%E4%B8%80%E5%8A%A0%E5%85%A8%E8%83%BD%E7%9B%92%E5%AD%9010.2.apk?preview)快捷菜单进入的9008模式

2.进度进行中切入 Fastboot

+ 在 MSM 刷写过程中，**持续按住音量 `-` 键**，直到手机自动重启进入 `Fastboot` 模式。

3.解锁 Bootloader 

执行解锁命令：

```
fastboot flashing unlock
```

在手机屏幕上通过音量键选择 **Unlock** 并按电源键确认。

此时**变砖**了，屏幕显示“设备损坏，要维修之类话”，并且长按电源键无反应。此时正确操作：拔掉电源键，同时按住**音量 `+` 和音量还有电源键**3个键，直到进入fastboot模式才松手，然后再连接电脑。

4.修复分区报错

打开 `1.Fix_Dedtroyed` 文件夹，运行 `1.Run_Me.bat`，用于修复可能出现的 `image destroyed`（镜像损坏/校验报错）提示。

## 刷入 ColorOS 16 移植包

1.进入 FastbootD（recover模式，屏幕显示“选择你的语言，中文、英语”）

+ 在 `fastboot`模式 命令行执行 `fastboot reboot fastboot`进入改模式

+ 首次进入好像要格式化，~~所以上面的步骤又进行了一遍，不知道对不对~~

2.执行主刷写脚本

+ 打开 `2.Flash` 文件夹，双击运行 `1_flash_all.bat`。 
+ 耐心等待脚本执行完毕，直到命令行窗口重新停留在可输入命令的 `cmd` 状态（切勿中途拔线或关闭窗口）。

3.格式化 Data 并重启

+ 刷写成功后，在 Recovery 或 Fastboot/系统提示界面执行 **Format Data**（格式化 Data 分区，彻底清除旧数据以避免卡开机或系统异常），随后重启进入系统。   

由于上面格式化了，所以这次没格式化。

## 安装Root软件

安装安装包里面的`ReSukiSU v4.2.0-rc1 Spoofed (35107).apk`

## 隐藏Root

一：安卓12-14 （Apacth）

+ [HMA-OSS](https://github.com/frknkrc44/HMA-OSS)
+ [Hide-My-Applist](https://github.com/dr-tsng/hide-my-applist)

1. 模板管理—创建黑名单应用模板—设置模板名称—编辑列表—勾选root相关应用
2. 应用管理—启用隐藏—模板设置—工作模式—黑名单—已启用应用模板—勾选黑名单

设置完成后还可`备份配置`和 `还原配置`。

PS：系统自带软件：/my_heytap/app/Chrome

二：安卓16（ReSukiSU）

+ [**悲伤一键隐藏环境**](https://www.coolapk.com/feed/74740293?s=YjZjZjQxNWIzZWE4NDFnNmFlNTJmOTV6a1651)

1. 打开Root面具找到右下角➕号刷写模块，先择【悲伤一键隐藏.zip】
2. 开机后在模块里面打开悲伤环境模块的webui界面

+ 更新密钥文件，这里分为通用密钥和机型密钥，机型密钥不一定兼容常规的环境检测软件，没有特殊需求的情况下，选通用密钥更新

![](1.jpg)

+ 打开`应用隐藏管理`功能，这里先导入`一键云端配置`，导入好云端的配置之后，再将设备的风险应用给添加进去（风险应用：lsp插件、Root软件、其他的一些不想被检测到的应用）

![](2.jpg)

3.这里隐藏BL模块（**未进行**），我们使用Oh My Keymint-R1-1.3.6，我们进入模块的Web界面，同步一下安全补丁（这里有酷友说使用这个模块会导致抖音封30天，这里只需要使用默认配置即可，不要动其他的，就不会出现这个问题，同样，这个模块也支持更新keybox如果对谷歌秘钥有要求，也可以使用这个模块更新后的密钥尝试一下）

![](3.jpg) ![](4.jpg) 

## Instructions.txt

Unzip the Zip

If coming from Stock/Custom ROM

i-Extract 9008.zip and open  "MSM download tool.exe"->Select others->Select target ColorOS15 and untick the sha256 checkmark->Start
->power off your phone and hold vol+ and vol- (no power button) and connect to your PC

ii-Hold vol- while processing until it auto boots to fastboot

iii-Now unlock bootloader and reboot to bootloader and open "1.Fix_Dedtroyed" folder->"1.Run_Me.bat" file to fix image destroyed error



If coming from Other/Previous Ports skip the above part



i-Reboot to FastbootD

ii-Open "2.Flash" Folder->"1_flash_all.bat" and wait till the command "cmd" shows 

iii->After successful flash Format Data  and reboot only for 9R!!!

iv->If 8T Open "3.8T" Folder->"1.bat" and after successful flash Format Data and Reboot

If you get fingerprint crash issue then flash this odm by

""fastboot flash odm "path to your odm.img" " in fastbootd

link : https://t.me/bruce_roms/50961

That's It!!

## 附以前的一些杂乱记录

一：拔掉数据线，三键同按一直按，直到进入fastboot，插电脑。

二：进入daxiaamu文件夹，在当前目录打开cmd

（1）  fastboot devices

（2）  fastboot getvar all （前面两步应该没用）

（3）  fastboot boot E:\Administrator\Desktop\daxiaamu\9r8t-ab-color12.img

（路径是直接把TWRP拖入cmd生成的，刷入TWRP，然后手机进入TWRP页面，此时手机进入了9008模式，进入9008模式要立马刷机，不然会退出，又要重新操作一遍）

---

**9008****模式：**

**1.**  **进入9008****模式不做如何操作，就会重启手机。****提前打开设备管理器和刷机工具，****关机后****同时按住音量加减键，连接数据线进入9008模式。**

**2.**  **安装9008****驱动后，端口不显示，只有进入9008****模式，连接手机后，端口才显示，****刷完机9008端口就会消失。**

**3.**  **Color os** **root****后，同时按住音量加减键，连接数据线可能会进入fast boot模式，这时先用数据线连接手机电脑，并打开设备管理器和刷机工具，然后手机端安装**[**一加全能盒子**](https://optool.daxiaamu.com/optool/)**，里面有重启进入9008模式选项。**

**4.**  **连接成功后，要立马开始，不然会重启，刷完机9008端口就会消失。**
