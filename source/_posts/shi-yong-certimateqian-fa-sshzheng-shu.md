---
title: 使用certimate签发ssh证书
date: "2025-02-27T10:26:50.543962658Z"
updated: "2025-02-27T10:30:44.380736576Z"
categories:
  - - linux运维
tags:
  - 杂项
cover: /upload/zhuye2.jpg
views: 21
comments_count: 0
likes: 0
raw_html: true
---

<p style="">git地址 https://github.com/usual2970/certimate</p><p style="">[注:一次只能签发三个月,好消息是能签发泛域名,坏消息 微信中不咋认可]</p><figure class="highlight plaintext"><table><tr><td class="gutter"><pre><span class="line">1</span><br><span class="line">2</span><br><span class="line">3</span><br><span class="line">4</span><br><span class="line">5</span><br><span class="line">6</span><br></pre></td><td class="code"><pre><span class="line"></span><br><span class="line">#linux 启动命令</span><br><span class="line">./certimate serve</span><br><span class="line"></span><br><span class="line">#windows 解压后文件夹内执行 </span><br><span class="line">certimate.exe serve</span><br></pre></td></tr></table></figure><p style="">2.获取域名所在云服务商<span style="font-size: 16px; color: rgb(31, 35, 40)"> 目前支持如下</span></p><p style=""><span style="font-size: 16px; color: rgb(31, 35, 40)"><img src="/upload/image-iyrr.png" width="241px" height="395px" style="display: inline-block"></span></p><p style=""><span style="font-size: 16px; color: rgb(31, 35, 40)">3.证书部署支持部署的云服务器(支持本地)</span></p><p style="">4. 获取云服务商<span style="font-size: 16px; color: rgb(31, 35, 40)">授权信息,腾讯云如下格式(不知道怎么获取问ai),添加如下保存即可</span></p><figure class="highlight plaintext"><table><tr><td class="gutter"><pre><span class="line">1</span><br><span class="line">2</span><br></pre></td><td class="code"><pre><span class="line">secretId: your-secret-id</span><br><span class="line">secretKey: your-secret-key</span><br></pre></td></tr></table></figure><p style=""></p><p style=""><img src="/upload/image-fytw.png" width="389px" height="336px" style="display: inline-block"><img src="/upload/image-vkok.png" width="422px" height="365px" style="display: inline-block"></p><p style=""><img src="/upload/image-zyej.png" width="459px" height="295px" style="display: inline-block"></p><p style="">本人网站用内网穿透部署的,只能生成后下载到本地在上传到三方穿透平台</p><p style=""><img src="/upload/image-yktr.png" width="100%" height="100%" style="display: inline-block"></p>
