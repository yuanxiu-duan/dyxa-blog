---
title: supervisord启动项目报错
date: "2023-04-21T14:42:26.663Z"
updated: "2024-09-03T09:37:12.460666321Z"
categories:
  - - linux运维
tags:
  - supervisord
cover: /upload/zhuye2.jpg
views: 426
comments_count: 0
likes: 0
---

1. supervisorctl restart xxx  报错如下 
```
error: <class 'xmlrpclib.Fault'>, 
<Fault 6: 'SHUTDOWN_STATE'>: file: /usr/lib64/python2.7/xmlrpclib.py line: 794
```
执行如下
```
ps -aux|grep supervisord
kill -9 xxx
touch /var/run/supervisor.sock
supervisord -c /etc/supervisord.conf
```
