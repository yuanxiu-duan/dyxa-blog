---
title: 多个版本的nodejs共存处理办法
date: "2023-08-17T01:32:22.599Z"
updated: "2024-12-19T06:59:32.621999724Z"
categories:
  - - 前端开发
tags:
  - node
cover: /upload/zhuye2.jpg
views: 355
comments_count: 0
likes: 0
---

nvm 全称 node.js version management ， 是开源的 nodejs 版本管理工具，windows 版本的 nvm 可以在下面地址下载：
https://link.zhihu.com/?target=https%3A//github.com/coreybutler/nvm-windows/releases
（1）安装nvm

下载好 nvm 后，首先就是安装，我下载的是 exe 安装包，安装很简单，双击打开后，一直 “下一步” ，直到安装完成即可。

安装完后，在 windows 开始菜单中找到 “命令提示符”，最好以管理员方式打开，然后输入命令：
```
nvm version
```

显示出 nvm 版本信息说明安装成功，如下图所示：

![image-1725345113480.png](/upload/image-1725345113480.png)
 
接着输入命令：nvm ls

查看已经安装的 nodejs 版本列表，如下图所示：

![image-1725345121427.png](/upload/image-1725345121427.png)
 
（2）安装 nodejs

接下来安装 nodejs ，安装时必须指定版本号，比如安装 18.17.1版本输入：
```
nvm install 18.17.1
```

![image-1725345135643.png](/upload/image-1725345135643.png)

此时再输入查询命令：
```
nvm ls
```
显示如下图所示：

![image-1725345145118.png](/upload/image-1725345145118.png)

切换版本输入如下命令
```
nvm use 18.17.1
```
查看当前node版本
```
node -v
```

![image-1725345158287.png](/upload/image-1725345158287.png)

如此就切换过来了
