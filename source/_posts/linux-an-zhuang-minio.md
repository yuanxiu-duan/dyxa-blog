---
title: linux 安装minio
date: "2023-06-26T09:25:10.163Z"
updated: "2025-09-16T01:09:43.688010445Z"
categories:
  - - linux运维
tags:
  - minio
cover: /upload/zhuye2.jpg
views: 378
comments_count: 0
likes: 0
---

1.下载

```
mkdir /usr/local/minio

wget https://dl.minio.org.cn/server/minio/release/linux-amd64/minio

chmod -x minio
```

2. minio 配置文件

```
 vi /usr/local/minio/minio.conf
 
#账号密码
MINIO_ROOT_USER="minioadmin"
MINIO_ROOT_PASSWORD="minioadmin"
```

3.注册服务

```
 vi /etc/systemd/system/minio.service
 
[Unit]
Description=MinIO
Documentation=https://docs.min.io
Wants=network-online.target
After=network-online.target

[Service]
User=root
Group=root
EnvironmentFile=-/usr/local/minio/minio.conf
#启动命令 端口指定以及 文件存储地址
#1.X版本没有9001端口
#ExecStart=/usr/local/minio/minio server --address :9000 /opt/minio/data
ExecStart=/usr/local/minio/minio server --address :9000 --console-address :9001  /opt/minio/data

Restart=on-failure
RestartSec=5s

[Install]
WantedBy=multi-user.target


```

4.设置开机启动

```
 systemctl enable minio
 systemctl daemon-reload 
 systemctl start minio
 systemctl stop minio
 
```
