---
title: idea运行微服务内存爆炸处理办法
date: "2022-07-07T08:36:32.360Z"
updated: "2024-12-19T07:14:12.557221600Z"
categories:
  - - JAVA开发
cover: /upload/zhuye2.jpg
views: 421
comments_count: 0
likes: 0
---


```
-Xms128m -Xmx512m -XX:PermSize=64M -XX:MaxPermSize=128m
```

如图所示
![image-1725347269933.png](/upload/image-1725347269933.png)
