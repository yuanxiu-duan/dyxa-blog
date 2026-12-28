---
title: uni-app微信小程序uni.navigateTo多次跳转无效跳转无效问题
date: "2023-02-10T14:35:01.615Z"
updated: "2024-12-19T07:04:20.928697764Z"
categories:
  - - 前端开发
tags:
  - uniapp
cover: /upload/zhuye2.jpg
views: 738
comments_count: 0
likes: 0
---

**场景需求：从小程序A页面跳转到小程序B页面，然后B页面还可以跳到A页面。**
跳转失效原因：
–1.uni.navigateTo只能跳转到非tabBar页面，tabBar导航栏页面只能用uni.switchTab方法跳转；
–2.uni.navigateTo跳转的页面栈太多了，超过十层页面栈就会导致跳转失败。
–3.uni.navigateTo跳转的页面路径没有在pages.json内配置
![image-1725345717994.png](/upload/image-1725345717994.png)
 解决办法：
1.尽量使用uni.redirectTo替换uni.navigateTo；因为uni.redirectTo会关闭当前页面，跳转到应用内的某个页面。
2.wx.navigateTo ，跳转超过10次怎么点不动的解决办法。

uni.navigateTo一定会触发下一页的onLoad和onShow，且获取参数是在onLoad内
 
原文链接：https://blog.csdn.net/i_am_a_div/article/details/120862786
