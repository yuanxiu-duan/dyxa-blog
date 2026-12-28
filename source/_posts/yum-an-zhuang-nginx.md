---
title: yum 安装nginx
date: "2023-06-26T09:29:25.372Z"
updated: "2024-09-03T09:37:13.538749620Z"
categories:
  - - linux运维
tags:
  - nginx
cover: /upload/zhuye2.jpg
views: 299
comments_count: 0
likes: 0
---

1. yum源中默认没有nginx需要自己配置
```
yum install yum-utils

#通过vim在没有该文件的情况下，直接创建新文件
vim /etc/yum.repos.d/nginx.repo

```
2.编辑文件内容
```
[nginx-stable]
name=nginx stable repo
baseurl=http://nginx.org/packages/centos/$releasever/$basearch/
gpgcheck=1
enabled=1
gpgkey=https://nginx.org/keys/nginx_signing.key
module_hotfixes=true

[nginx-mainline]
name=nginx mainline repo
baseurl=http://nginx.org/packages/mainline/centos/$releasever/$basearch/
gpgcheck=1
enabled=0
gpgkey=https://nginx.org/keys/nginx_signing.key
module_hotfixes=true

```

3. yum 安装
```
yum install nginx
 systemctl enable yum
 systemctl daemon-reload 
 systemctl start yum
 systemctl stop yum
```
