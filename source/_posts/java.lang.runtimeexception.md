---
title: " java.lang.RuntimeException: 在系统中发现了多个分页插件，请检查系统配置!"
date: "2023-06-12T07:23:23.397Z"
updated: "2024-09-03T09:37:12.963380195Z"
categories:
  - - JAVA开发
cover: /upload/zhuye2.jpg
views: 162
comments_count: 0
likes: 0
---

 遇到这个问题，不一定是你的代码出现了问题 ，还有可能由于使用多分支开发，然后你开了JRbel自动编译，才造成这个错误。
 解决办法:停止报错项目 ,maven clean一下 重新启动就好了
