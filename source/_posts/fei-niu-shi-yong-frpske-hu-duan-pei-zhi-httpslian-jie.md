---
title: 飞牛使用frps客户端配置https链接
date: "2025-04-17T09:52:01.085026363Z"
updated: "2025-04-17T10:05:23.707700238Z"
categories:
  - - nas
tags:
  - nas
cover: /upload/zhuye2.jpg
views: 65
comments_count: 0
likes: 0
raw_html: true
---

<p style="">先放一个好东西: <a href="https://www.xn--v6qw21h0gd43u.xn--fiqs8s/" target="_blank">内网穿透中国联盟</a></p><p style="">1.开始使用frps客户端时候发现只能配置http链接(毕竟服务器不是自己的,没办法给服务端放证书),然后飞牛自带的nginx目测没法改配置.新增了一个域名配置,执行<code>./nginx -s reload </code> 之后,配置直接消失了,然后各种找资料发现了一个<a href="https://caddyserver.com/" target="_blank" class="item">HTTP服务器</a><a href="https://caddyserver.com/" target="_blank">caddy</a>,超级好使.</p><p style="">2.本方案使用docker安装,第一步先创建两个文件夹,我直接在飞牛里面创建然后获取原始路径<br> (1)  创建两个文件夹<code>  /xxx/xxx/xxx/caddy/config/  /xxx/xxx/xxx/caddy/data</code> </p><p style=""> (2) config放入需要映射的域名相关信息,示例如下</p><figure class="highlight plaintext"><table><tr><td class="gutter"><pre><span class="line">1</span><br><span class="line">2</span><br><span class="line">3</span><br><span class="line">4</span><br><span class="line">5</span><br></pre></td><td class="code"><pre><span class="line"> blog.qiyueliuhuo.top {</span><br><span class="line">    #此处放的是域名的证书 使用的是docker内部空间的地址,然后映射的本博客的docker名称,需要加到同一个docker自定义网段中</span><br><span class="line">  tls /data/blog.qiyueliuhuo.top.crt /data/blog.qiyueliuhuo.top.key</span><br><span class="line">    reverse_proxy halo:8090</span><br><span class="line">}</span><br></pre></td></tr></table></figure><p style="">(3)将相关证书放入data目录下[有说明如果注释tls这一行,则会自动生成]</p><p style=""><img src="/upload/image-gqzo.png" width="991px" height="130px" style="display: inline-block"></p><ol start="3"><li><p style="">docker相关命令(相关自定义网段我是手动添加的,进入容器详情勾选相关相同网段的信息就行)</p></li></ol><figure class="highlight plaintext"><table><tr><td class="gutter"><pre><span class="line">1</span><br></pre></td><td class="code"><pre><span class="line">sudo docker run -d  --name caddy  -p 8443:443  -v /xxx/xxx/xxx/caddy/config/Caddyfile:/etc/caddy/Caddyfile  -v /xxx/xxx/xxx/caddy/data:/data   caddy:latest</span><br></pre></td></tr></table></figure><p style=""><img src="/upload/image-mpnz.png" width="100%" height="100%" style="display: inline-block"></p><p style="">然后frps客户端配置的端口号就是docker映射的8443,经过中转访问博客的容器中的端口号,就可以使用https访问了</p><p style="">4.关于frps客户端配置 我使用的是LoCyanFrp  直接在<a href="https://dashboard.locyanfrp.cn/proxies/config" target="_blank">配置文件</a>中复制相关配置粘贴到飞牛NAS中的客户端中保存就好,ps:此时映射端口是8443</p>
