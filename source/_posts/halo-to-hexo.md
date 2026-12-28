---
title: 从 Halo 到 Hexo：博客静态化迁移复盘
date: "2026-12-28T09:40:00.000Z"
categories:
  - 建站
tags:
  - Hexo
  - Cloudflare
  - GitHub
  - 运维
cover: /upload/cover-halo-to-hexo.png
---

这个博客原来运行在 Halo 上。Halo 用起来挺顺手，但运行它需要一直占着一套服务端和数据库，对一个以文章为主的个人博客来说，有点浪费。刚好看到友链「前端路漫漫」把源码放在 GitHub、用 Cloudflare Pages 部署静态博客，就想着也照这个路子迁一次。

现在写文章的流程变成了：本地写 Markdown，push 到 GitHub，GitHub Actions 构建，Wrangler 发布到 Cloudflare Pages。域名还是走腾讯 EdgeOne，源站指向 Pages。

外观没有推倒重来。首页左栏、橙色导航、文章卡片、分类标签和友链页，都尽量留着原来的 Joe3 风格。

## 一、迁移结果

84 篇旧文章迁了过来，加上现在这篇，站内一共有 85 篇。旧站文章和迁移结果大致如下：

| 项目 | 结果 |
| --- | --- |
| 迁移文章 | 84 篇 |
| 原文格式 | Markdown 47 篇、Halo HTML 37 篇 |
| 转换的代码块 | 193 个 |
| 分类 / 标签 | 11 个分类、30 个标签 |
| 未挂分类的文章 | 5 篇，保留未分类状态 |

旧站的 11 个分类、30 个标签都保留了。加上本文新增的「建站」分类和 Hexo、Cloudflare、GitHub 三个标签，现在站点有 12 个分类、33 个标签。

标题、正文、时间、分类、标签、封面和置顶信息都迁了过来。旧站每篇文章的浏览数、评论数和点赞数也写进了文章头部，作为迁移时的数据快照。

## 二、整体架构

迁移完成后，整个站点这样运转：

1. 在本地 `source/_posts/` 写 Markdown；
2. `git push` 到 GitHub 仓库的 `main` 分支；
3. GitHub Actions 执行 `npm ci` 和 `hexo generate`，生成 `public/`；
4. Wrangler 把 `public/` 和 `functions/` 发布到 Cloudflare Pages；
5. 访客经 EdgeOne 打开 Pages；页面里的统计请求由 `/api/stats` 交给 Pages Functions 读写 D1。

现在只有 `/api/stats` 一个运行时接口，其余页面都是构建时生成的 HTML、CSS、JS 和图片。EdgeOne 是域名入口，Cloudflare Pages 放静态页面和 Functions，D1 只存全站访问计数。

## 三、内容迁移：从 Halo JSON 到 Hexo 文章

### 1. 先导出，再转换

旧站内容先导出成 JSON，里面包括文章、页面、分类、标签和附件清单。原始导出放在 `data/halo/`，转换脚本是 `tools/migrate-halo.cjs`，它把结果写进 `source/_posts/`。这个脚本只在迁移阶段用，不参与日常构建。

转换时，脚本会按分类 ID、标签 ID 找到显示名，写进 Hexo 的 front-matter；slug 优先沿用旧数据，清理非法字符，遇到重复时追加文章 ID 前缀。发布时间取 `publishTime`，更新时间取 `lastModifyTime`，封面、置顶、阅读、点赞和评论数也都保留下来。

正文以 `<` 开头的 37 篇标记为 Halo HTML，其余 47 篇按 Markdown 处理。运行结束后脚本还会生成迁移报告，记录文章数量、代码块转换数、缺失分类和重复 slug。

分类在 Hexo 里的写法容易踩坑。同一篇文章有多个互相独立的分类时，每个分类要各占一层内层列表，例如：

```yaml
categories:
  - - docker
  - - linux运维
```

如果只写一个列表，Hexo 可能会把它们当成父子分类。旧数据里还有 2 篇文章引用的分类 ID 找不到对应记录，最后共有 5 篇没有分类。我没有硬造分类名，保留了空分类，之后遇到再补。

### 2. HTML 文章和代码块

37 篇旧文章是 Halo 编辑器直接输出的 HTML。整篇交给 Markdown 渲染器处理，容易改坏正文里的结构，所以迁移时给它们加了 `raw_html: true`，并写了 `scripts/raw-html-posts.js`：渲染前把正文换成占位符，渲染后再换回原始 HTML。

HTML 里的代码块是 `<pre><code class="language-...">` 结构，和 Hexo 主题的代码展示方式不一样。脚本用 `hexo-util` 的 `highlight()` 把 193 个代码块转成 Hexo 的 `figure.highlight` 结构，再交给 Hexo 渲染。代码里的空行、注释和行号都保留下来。

### 3. 分类、标签和旧评论

`_config.yml` 里的 `category_map`、`tag_map` 把中文分类和标签映射成 URL 里的英文 slug。这次文章新增了「建站」分类和 Hexo、Cloudflare、GitHub 三个标签，对应的映射也一起补上了。

旧站评论没有迁过来。旧评论本来就不多，这次先把评论功能关掉，主题里的 Waline 配置入口还留着，之后想开再配服务端。

## 四、外观与前端：哪些东西真的在用

主题目录 `themes/joe3` 是从 Halo 版 Joe3 迁移过来的 Hexo 主题，模板用 EJS 重写。站点外观基本没变：橙色主题色、左栏的作者和标签、首页文章卡片，以及分类、标签和友链页都保留下来。页脚、菜单、作者信息这些开关放在根目录的 `_config.joe3.yml`，主题自带的默认配置作为底层，之后升级能少改一些地方。

主题源码里打包的库不少，页面实际加载的只有模板引用到的那些。现在用上的前端部分如下：

| 模块 | 作用 | 备注 |
| --- | --- | --- |
| Joe3 主题 | 页面布局、暗色模式、响应式 | EJS 模板，样式放在主题 `css` 目录 |
| jQuery 3.5.1 | 主题脚本依赖 | 本地文件 |
| Clipboard.js + Qmsg | 代码块「复制」按钮、复制成功提示 | 本地文件，代码复制功能开启 |
| WOW.js + Animate.css | 页面滚动入场动画 | 当前启用 |
| Font Awesome + 阿里图标字体 | 图标 | 阿里图标字体走 `at.alicdn.com` |
| 3D 标签云（3dtag） | 侧栏标签的 3D 展示 | 主题内本地脚本；移动端或加载失败时回退静态标签 |
| 本地搜索 | 搜索文章标题和正文 | 构建时生成 `search.json`，前端 `hexo-joe.js` 读取 |
| 字数、阅读时间 | 文章卡片信息 | 自定义 Hexo helper，约 300 字/分钟 |
| 相关文章 | 文章底部推荐 3 篇 | 按标签、分类加权计算 |
| 代码高亮 | 构建时生成带行号的代码块 | Hexo 自带 highlight，客户端没有 highlight.js/Prism |

搜索没有接 Algolia、Meilisearch，也没有安装 `hexo-generator-searchdb`。主题自带的 generator 在每次构建时把文章标题、URL 和正文摘要写进 `search.json`，前端的 `hexo-joe.js` 读取后做大小写不敏感的匹配；摘要会截取前 5000 个字符，避免搜索文件过大。

3D 标签云也不是从 CDN 拉的服务，`3dtag.min.js` 放在主题的 `source/lib/3dtag/` 下，只在侧栏标签启用时加载。页面上还保留一份静态标签列表，移动端或脚本加载失败时用它顶上。

代码高亮在 Hexo 构建时就完成了，生成的 HTML 里已经有高亮结构和行号；浏览器里的 Clipboard.js 只负责复制按钮。

主题的 `source/lib/` 下还能看到 Swiper、Fancybox、lazysizes、APlayer、Prism 等库，但 `scripts.ejs` 没有引用它们，不算当前启用的插件。评论（Waline）、PJAX、文章目录、音乐播放器、天气和星空特效也都关着。

外部请求目前主要有两处：head 从 `at.alicdn.com` 加载图标字体，侧栏会请求 `v2.jinrishici.com/one.svg` 获取每日诗句。配置里打开了 Mermaid，但只有正文出现 `class="mermaid"` 时才会从 jsDelivr 按需加载；本文用文字步骤说明架构，没有用到它。

迁移时还改了两处外观：favicon 从作者头像中独立出来，换成单独的蝴蝶图标；移除了从 Halo 带来的 GitHub 登录入口，静态博客用不上这个交互。

## 五、全站统计：Pages Functions + D1

静态化之后，页面都是构建时生成的 HTML，页脚的「总访问 / 总访客」需要单独找地方计数。统计这块我没有接第三方服务，直接用 Cloudflare Pages 的 Functions 和 D1 写了一个小接口。

1. 页面加载时，`site-stats.js` 从浏览器的 `localStorage` 读取访客 UUID，没有就生成一个保存下来；
2. 前端把 UUID `POST` 到 `/api/stats`；
3. Pages Function 校验请求方法、JSON 格式、载荷大小和 UUID，常见爬虫 UA 直接返回 204，不计数；
4. 普通请求写入 `visitors` 表，只有新的 UUID 才增加访客数（UV）；
5. 每次成功请求都会让访问量（PV）加一，再从 D1 读回最新的 `pv`、`uv` 填进页脚。

D1 里有两张很小的表：

- `stats`：键值对，目前存 `pv`、`uv` 两个计数；
- `visitors`：保存访客 UUID 和首次出现时间。

上线时为了和旧站数据衔接，我把 4,893 次访问 / 49 位访客作为初始值，之后在这个基础上累加。

UV 是按浏览器 UUID 去重的，不等于真实访客人数。清掉浏览器数据、换浏览器或开隐私窗口，都会被算成新访客；禁用 JavaScript 或接口失败时，这次访问不会计数。这个函数不记录 IP，也不依赖第三方脚本，页面只多了一个 `fetch('/api/stats')` 请求。

## 六、发布流程

发布由 `.github/workflows/deploy.yml` 完成：

- 推送到 `main`、提 PR，或手动触发 `workflow_dispatch` 都会启动构建；
- build 任务使用 Ubuntu 和 Node 22，执行 `npm ci`、`npm run build`，再把 `public/` 作为 artifact 上传；
- deploy 任务只在非 PR 时执行，下载构建产物后用 Wrangler 4 发布到 Cloudflare Pages；
- Cloudflare 的 API Token 和账号 ID 存在 GitHub Secrets 里，仓库本身不保存密钥；
- `functions/` 目录会随发布一起上传，D1 的数据库绑定名是 `STATS_DB`。

构建和部署是分开的两个 job。构建失败不会动线上；需要的话也可以手动触发一次。PR 只跑构建，不发布，可以先看构建结果再合并。

本地预览只需要：

```bash
npm ci
npm run build
npm run serve
```

Hexo 会把页面生成到 `public/`，`npm run serve` 默认监听 4000 端口。我本机是 Node 18，页面构建可以跑；本地调试 Functions 得用 Node 22.19 以上和可用的 Wrangler/workerd 环境，CI 使用的则是 Node 22。

EdgeOne 那边只需要把源站指向 Cloudflare Pages 的生产地址，源站的 Host、SNI 和证书按 Pages 的要求设置。这次我没有改 EdgeOne 的配置；上线后如果碰到旧页面缓存，清一下对应 URL 就够了。

## 七、日常写作与维护

日常写文章就是在 `source/_posts/` 里加一个 Markdown 文件。一个最简单的示例：

```yaml
---
title: 新文章标题
date: "2026-12-28T09:40:00.000Z"
categories:
  - 建站
tags:
  - Hexo
cover: /upload/example.jpg
---
```

平时写的时候记住几件事：

- 图片放到 `source/upload/`，正文用 `/upload/xxx.png` 引用；
- 分类和标签如果用了新名字，需要同时补 `_config.yml` 的 `category_map`、`tag_map`，这样生成的分类/标签 URL 才会是预期的英文 slug；
- 友链页的数据在 `source/_data/links.yml`，不改模板也能加友链；
- 菜单、作者、主题开关在 `_config.joe3.yml`；站点地址、固定链接、分页等全站配置在 `_config.yml`；
- 每次修改后本地 `npm run build` 检查一遍，`git commit`、`git push` 后等 Actions 完成部署；
- 要手动改统计数字，可以在 Cloudflare 的 D1 控制台执行 SQL，比如设回上线时的基线：

```sql
UPDATE stats SET value = 4893 WHERE key = 'pv';
UPDATE stats SET value = 49 WHERE key = 'uv';
```

如果要重新运行迁移脚本，一定要注意：`tools/migrate-halo.cjs` 一开始会把 `source/_posts/` 下现有的 `.md` 全部清空再重新生成，包括迁移之后新写的文章。重跑前先备份或提交，或者只把它当作一次性工具。

## 八、费用和免费额度

按当前 Cloudflare 官方文档（2026 年 12 月），Pages、Functions 和 D1 的免费额度如下：

- Cloudflare Pages 的静态资源请求免费，不按请求数收费；
- Pages Functions 和 Workers 共用 Workers 额度，Free 计划每天 100,000 次请求，按账号合并计算；
- D1 Free 每天 5,000,000 行读取、100,000 行写入，总存储 5GB；
- 超额后，免费计划不会自动升级到付费计划。Workers 超额的请求会被拒绝（错误码 1027），D1 超额后查询会失败，是否升级由账号所有者决定；
- 如果升到 Workers Paid，起价 5 美元/月，包含每月 1,000 万次请求和 3,000 万 CPU 毫秒；D1 付费计划也有更高的月读取、写入和存储额度。

具体数字以官方计费页为准：[Pages Functions 计费](https://developers.cloudflare.com/pages/functions/pricing/)、[Workers 计费](https://developers.cloudflare.com/workers/platform/pricing/)、[D1 计费](https://developers.cloudflare.com/d1/platform/pricing/)。

GitHub 这边，公开仓库用标准 runner 跑 Action 一般不计费。以后把仓库改成私有的话，GitHub Free 每月会包含一定计算额度，超出后按用量计费，规则见 [GitHub Actions 计费文档](https://docs.github.com/en/billing/concepts/product-billing/github-actions)。

这套统计接口每次访问只写 1 行（老访客）或 3 行（新访客），读几行计数，没有记录 IP，也没有图片或大数据存储。以个人博客的访问量来说，离每日 10 万次请求的免费线还很远。

## 九、相关项目地址

迁移中用到的开源项目：

- 核心：[Hexo](https://github.com/hexojs/hexo)。主题用 [hexo-theme-joe3](https://github.com/xierenwen/hexo-theme-joe3)（CC BY-NC-SA 4.0），视觉来自 [Halo Theme Joe3.0](https://github.com/jiewenhuang/halo-theme-joe3.0)；迁移前的博客程序是 [Halo](https://github.com/halo-dev/halo)。
- 部署：[Wrangler](https://github.com/cloudflare/workers-sdk)、[actions/checkout](https://github.com/actions/checkout)、[actions/setup-node](https://github.com/actions/setup-node)、[actions/upload-artifact](https://github.com/actions/upload-artifact)、[actions/download-artifact](https://github.com/actions/download-artifact)。
- 前端：[jQuery](https://github.com/jquery/jquery)、[Clipboard.js](https://github.com/zenorocha/clipboard.js)、[Qmsg](https://github.com/WhiteSevs/Qmsg)、[WOW.js](https://github.com/dellacmatt/WOW)、[Animate.css](https://github.com/animate-css/animate.css)、[Font Awesome](https://github.com/FortAwesome/Font-Awesome)、[Mermaid](https://github.com/mermaid-js/mermaid)。

3D 标签云脚本没找到单独的上游仓库，目前跟着主题一起使用。

## 十、还没做好的地方

- 旧站评论没有迁移，评论区目前关闭；
- 「关于」页仍是主题的默认占位内容，后续可以再单独写；
- 有 5 篇文章保留未分类状态；
- 旧站每篇文章的浏览数是迁移时的快照，不会继续增长；现在实时更新的是全站 PV/UV；
- 本地调试 Functions 需要 Node 22.19+，而且迁移脚本会清空文章目录，这两点操作时都要留意。

文章、归档、分类、标签、搜索、友链和统计现在都已经跑起来。博客从需要常驻的 Halo 服务端，变成了 Git 提交后自动发布的静态站，日常只需要写 Markdown、提交，需要维护的东西少了很多。

这是迁移后新写的第 85 篇文章，也顺手把新的发布流程完整走了一遍。
