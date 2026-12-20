---
title: "ChatGPT 订阅小记"
slug: "58f1e0ab"
description: ""
date: 2026-12-19T23:08:01+08:00
lastmod: 2026-12-20T13:21:35+08:00
draft: false
toc: true
weight: false
image: ""
categories: []
shuoshuotags: ["技术"]
---

订了一个月 ChatGPT。先在电脑上试，付款时提示 `payment was not approved`，没订成。后来换到安卓手机，终于通过 Google Play 订上了。

Google Play 付款一开始也遇到「您的服务已部分暂停」，跟 [LINUX DO 这篇帖子](https://linux.do/t/topic/3107708) 说的情况类似。我这次直到关闭旧的付款资料、重新创建一份，才付成功。

我这次的处理步骤：到 [Google 付款中心](https://payments.google.com/)，先确认选对资料，再打开 [关闭工具](https://payments.google.com/payments/u/0/home#settings/launchWipeout=true)。[Google 官方说明](https://support.google.com/paymentscenter/answer/7688666?hl=zh-Hans) 提醒：关闭后无法恢复，交易记录也会失去访问权限。动手前先保存收据、检查现有订阅。

关闭旧资料后，再[创建新的付款资料](https://support.google.com/paymentscenter/answer/9028746?hl=zh-Hans#zippy=%2C%E4%BF%AE%E6%94%B9%E4%BB%98%E6%AC%BE%E8%B5%84%E6%96%99)。如果没有可用的付款资料，Google Play 会在结账时根据新填的付款信息创建一份。新资料填写免税州地址。

---

**【12月20日补充】**

后来试用后发现 Codex 的额度不符合我的需求，就申请了退款。Google Play 买的订阅，退款不在 Play 商店里申请，要去 OpenAI 帮助中心提交：

1. 打开 [OpenAI 帮助中心](https://help.openai.com/)，登录开通 Plus 时用的 ChatGPT 账号，点右下角聊天气泡。
2. 在客服聊天里输入「申请 ChatGPT Plus 退款（通过 Google Play 购买）」，按提示填写扣款日期、金额和退款原因。如果客服要订单号，到手机 Google Play → 头像 → 付款和订阅 → 预算和记录，复制 GPA. 开头的订单号。
3. 按真实原因填写即可。注意：取消订阅和申请退款是两步，只取消不会退已扣的钱。OpenAI 官方退款说明：[How do I request a refund for my ChatGPT subscription?](https://help.openai.com/en/articles/7232895-how-do-i-request-a-refund-for-my-chatgpt-subscription)

我这次和客服的完整对话：

> **我：** 申请 ChatGPT Plus 退款（通过 Google Play 购买）
>
> **客服：** 为了正确处理此请求，您申请退款的主要原因是什么？
>
> **我：** 我通过 Google Play 订阅了 ChatGPT Plus，主要是想用 Codex。试用后发现使用额度不符合我的需求，所以想申请退还本期订阅费用。我理解退款获批后，本期 Plus 权益会结束。
>
> **客服：** 您是否同意对 Google Play 上购买的 ChatGPT Plus 订阅全额退款 $19.99？这将立即取消订阅。
>
> **我：** 同意
>
> **客服：** 您已获得 19.99 美元的全额退款。您当前的订阅已取消。退款将在 10 个工作日内显示在您的银行对账单中。
