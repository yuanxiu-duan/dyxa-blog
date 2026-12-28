---
title: openresty处理非法访问
date: "2025-09-09T02:23:58.465690592Z"
updated: "2025-12-08T14:08:06.249931002Z"
categories:
  - - linux运维
tags:
  - nginx
cover: /upload/zhuye2.jpg
views: 19
comments_count: 0
likes: 0
raw_html: true
---

<p style=""></p><ol><li><p style="">更改相关配置,放开默认监听配置,更改默认监听跳转路径</p></li></ol><figure class="highlight plaintext"><table><tr><td class="gutter"><pre><span class="line">1</span><br><span class="line">2</span><br><span class="line">3</span><br><span class="line">4</span><br><span class="line">5</span><br><span class="line">6</span><br><span class="line">7</span><br><span class="line">8</span><br><span class="line">9</span><br><span class="line">10</span><br><span class="line">11</span><br><span class="line">12</span><br><span class="line">13</span><br><span class="line">14</span><br><span class="line">15</span><br><span class="line">16</span><br><span class="line">17</span><br><span class="line">18</span><br><span class="line">19</span><br></pre></td><td class="code"><pre><span class="line">server {</span><br><span class="line">    # 1. 监听 80 端口，并设置为默认服务器 (default_server)</span><br><span class="line">    # 这将捕获所有直接对 IP 地址的请求，以及所有未被其他 server 块匹配的域名请求。</span><br><span class="line">    listen 80 default_server;</span><br><span class="line">    listen [::]:80 default_server;</span><br><span class="line">    listen 443 ssl default_server; </span><br><span class="line">    listen [::]:443 ssl default_server; </span><br><span class="line">    listen 443 quic reuseport default_server; </span><br><span class="line">    listen [::]:443 quic reuseport default_server; </span><br><span class="line">    include /usr/local/openresty/nginx/conf/ssl/root_ssl.conf; </span><br><span class="line">    http2 on; </span><br><span class="line">    # 2. 将 server_name 设置为 &#x27;_&#x27; (下划线)</span><br><span class="line">    server_name _;</span><br><span class="line"></span><br><span class="line">    # 3. 拒绝所有请求</span><br><span class="line">    return 444; </span><br><span class="line">    </span><br><span class="line">    </span><br><span class="line">}</span><br></pre></td></tr></table></figure><ol start="2"><li><p style="">重启nginx,测试无误,相关ip请求就会被拦截</p></li></ol><figure class="highlight plaintext"><table><tr><td class="gutter"><pre><span class="line">1</span><br><span class="line">2</span><br></pre></td><td class="code"><pre><span class="line">nginx -t</span><br><span class="line">nginx -s reload</span><br></pre></td></tr></table></figure><p style=""></p>
