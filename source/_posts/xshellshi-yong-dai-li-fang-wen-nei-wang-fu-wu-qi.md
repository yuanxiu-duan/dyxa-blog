---
title: xshell使用代理访问内网服务器
date: "2025-07-24T13:34:43.058831518Z"
updated: "2025-11-21T07:21:45.886376350Z"
categories:
  - - linux运维
tags:
  - 杂项
cover: /upload/zhuye2.jpg
views: 17
comments_count: 0
likes: 0
raw_html: true
---

<p style=""><strong>首先连接跳板机</strong></p><p style="">1.选择隧道，点击添加<img src="/upload/image-bztg.png" width="100%" height="100%" style="display: inline-block"></p><p style="">2.选择Dynamic(SOCKS4/5),默认会监听1080端口，建议勾选仅接受本地连接</p><p style=""></p><p style=""><img src="/upload/image-aslm.png" width="475px" height="377px" style="display: inline-block"></p><p style="">3.选择代理，点击浏览</p><p style=""><img src="/upload/image-awfx.png" width="653px" height="386px" style="display: inline-block"></p><p style="">4.点击添加，在新的弹框里默认选择SOCKS5,端口1080不用更改，名称写自己想要写的，点击保存即可（跳板机在上图中的代理服务系不要选择）</p><p style=""><img src="/upload/image-idaa.png" width="442px" height="393px" style="display: inline-block"></p><p style="">5.新建一个内网服务器连接，ip地址为内网ip，其他的正常输入账号密码端口,然后在代理处选择刚刚新增加的代理保存，然后关闭xshell（忘了要不要关），重新打开先连接跳板机再连接内网服务器即可</p><p style=""><img src="/upload/image-sjzj.png" width="759px" height="379px" style="display: inline-block"></p><p style=""></p><p style=""></p><p style=""></p>
