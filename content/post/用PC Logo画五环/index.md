---
title: 用PC Logo画五环
description: "用 PC Logo 的嵌套 repeat 命令画奥运五环的代码记录，来自一次青年教师考试的题目复盘。"
categories:
  - 技术
tags:
  - 学习笔记
slug: 1f16c2b4
date: 2020-07-12 01:16:25
cover: false
---

 记得这是一次青年教师什么考试的题目，当然没能够做出来，有必要记录一下，代码如下：

```bash
cs
repeat 36+18[rt 5 fd 10 rt 5]
repeat 36+18[lt 5 fd 10 lt 5]
repeat 36[rt 5 fd 10 rt 5]
repeat 36[rt 5 fd 10 rt 5]
rt 90 repeat 36[rt 5 fd 10 rt 5]
pu bk 115 pd
repeat 36[rt 5 fd 10 rt 5]
```

参考链接：[用嵌套repeat画奥运五环 是pc logo 里的](https://zhidao.baidu.com/question/160053860.html)