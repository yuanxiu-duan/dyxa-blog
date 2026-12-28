---
title: spring cloud 项目引入jasypt-spring-boot-starter后application-{profile}的配置不生效
date: "2022-09-05T02:56:35.009Z"
updated: "2024-09-03T09:37:10.949657026Z"
categories:
  - - JAVA开发
cover: /upload/zhuye2.jpg
views: 639
comments_count: 0
likes: 1
---

>	 在引入jasypt-spring-boot-starter之后，发现application.yml与application-{profile}.yml 没有生效，在网上查询了一下，需要在boostrap.yml中设置 jasypt.encryptor.bootstrap属性为false，禁用对boostrap配置文件的加密支持，就可以解决application.yml与application-{profile}.yml 失效的问题。
如下****
```
#  当jasypt和springcloud一起使用时，bootstrap的配置会失效,所以需要设置jasypt为关闭状态
jasypt:
  encryptor:
    bootstrap: false
```
参考yakamy这位大佬说的，引发的原因是:

>	 当jasypt和springcloud一起使用时，bootstrap的配置会失效。
  追踪代码发现，spring在启动bootstrap容器后，当把bootstrap容器的environment合并到子容器时，只同步了OriginTrackedMapPropertySource类型 BootstrapApplicationListener，
  此时所有的PropertySource都已经被包装为EncryptablePropertySourceWrapper，所以会导致bootstrap的配置不会合并到子容器。

参考资料
[通过starter集成后bootstrap里的配置会被清除](https://github.com/ulisesbocchio/jasypt-spring-boot/issues/256)
 
原文链接：https://blog.csdn.net/cnamam/article/details/125960603
