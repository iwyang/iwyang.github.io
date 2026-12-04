---
title: 联想笔记本电脑升级bios
description: "联想小新 700 升级 BIOS 的步骤记录，包括查找驱动、安装新版 BIOS 以及升级后的问题处理。"
categories:
  - 技术
tags:
  - windows
slug: bb464c3c
date: 2020-05-26 10:25:25
cover: false
---

 2020.5.26　已升级安装最新bios版本：

```bash
2018/9/3  版本：BIOS Version: E5CN63WW,EC Version:E5IT23WW
```

> `Fn+F2`进入bios，`Fn+F12`选择启动顺序。

1.打开联想服务的驱动与下载网页：[查找驱动程序及工具软件](https://newsupport.lenovo.com.cn/driveDownloads_index.html)，选择`在站内查找设备驱动`， 输入你的电脑主机编号（可以在电脑背面的标签上找到，也可以安装联想电脑管家，会自动检测你的主机编号），确定后进入驱动下载界面。联想小新700（主机编号：R90JZRF4）直接点击：[小新 700-15ISK](https://newsupport.lenovo.com.cn/driveList.html?fromsource=driveList&selname=r90jzrf4)

2.在驱动列表中找到bios驱动，下载安装即可，当然，这个界面的所有驱动你都可以下载安装。

总结：如果升级完bios，每回重启完电脑声音总是静音的话，下载[驱动人生](https://www.160.com/)，重新安装声卡驱动。此外升级bios后，可解决小新700无故自动休眠问题。

