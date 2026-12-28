---
title: "Git】pull 分支报错 fatal: Need to specify how to reconcile divergent branches..."
date: "2022-08-31T08:17:22.652Z"
updated: "2024-09-03T09:37:11.177197421Z"
cover: /upload/zhuye2.jpg
views: 414
comments_count: 0
likes: 0
---

分析：这是由于你拉取pull分支前，进行过merge合并更新分支操作，而其他人在你之前已经push过一个版本，导致版本不一致

第一种解决方法：比较简单

执行git config pull.rebase false
默认将pull下来的代码与现有改动的代码进行合并
但是可能会造成代码冲突，需要处理下这个问题，代码冲突如果2个人都改了同一个文件，需要联系之前push的同学，看看这块代码怎么保存

原文链接：https://blog.csdn.net/qq_45677671/article/details/122574671
