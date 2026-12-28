---
title: 微信支付错误：201 商户订单号重复
date: "2025-02-24T09:05:11.778445983Z"
updated: "2025-11-21T07:22:07.490930809Z"
categories:
  - - JAVA开发
tags:
  - 微信支付
cover: /upload/zhuye2.jpg
views: 22
comments_count: 0
likes: 0
raw_html: true
---

<p style=""><span style="font-size: 16px; color: rgb(51, 51, 51)">在开发网页微信支付的时候，微信返回&nbsp;</span><strong>OUT_TRADE_NO_USED：商户订单号重复 </strong><span style="font-size: 16px; color: rgb(51, 51, 51)">的错误，查找一番API后，发现不是商户订单号重复的问题</span></p><p style=""><strong>场景</strong><span style="font-size: 16px; color: rgb(77, 77, 77)">：使用微信支付，在微信支付界面，由于余额不足等原因，没有进行支付并关闭了支付页面，此时订单状态为“待支付”，从业务角度来说，应该允许用户继续支付。但是再次支付时，微信接口返回“201 商户订单号重复”的错误提示。</span></p><p style=""><span style="font-size: 16px; color: rgb(51, 51, 51)">测试复现发现是订单信息有变化导致的(本系统涉及当日多单唯一一单有补贴)</span></p><p style=""><span style="font-size: 16px; color: rgb(51, 51, 51)"><img src="/upload/image-xija.png" width="100%" height="100%" style="display: inline-block"></span></p><p style=""><span style="font-size: 16px; color: rgb(51, 51, 51)"><img src="/upload/image-mqfn.png" width="100%" height="100%" style="display: inline-block"></span></p><p style=""><strong>解决办法</strong>：待支付的订单号（即商户订单号，out_trade_no），再次支付时，务必保持<strong>商品描述</strong>字段和上次请求的内容<strong>完全一致</strong>。</p><p style=""><img src="/upload/image-lwao.png" width="100%" height="100%" style="display: inline-block"></p><p style=""></p><p style="line-height: 24px">　　　　另外，如果价格改变，也不能重复提交，只能重新生成订单号，重新向微信发起支付请求</p>
