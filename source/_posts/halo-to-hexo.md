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

这个博客之前运行在 Halo 上。Halo 用起来顺手，但对一个以文章为主的个人博客来说，让服务端和数据库一直常驻，资源开销确实有些浪费。刚好看到友链「前端路漫漫」用 GitHub 存源码、Cloudflare Pages 部署静态博客，于是我决定照着这个方向，把站点整体迁到静态架构。

现在的新链路是：**在本地写 Markdown，提交到 GitHub，由 GitHub Actions 构建，再由 Wrangler 发布到 Cloudflare Pages**。域名继续由腾讯 EdgeOne 加速，EdgeOne 后面的源站指向 Cloudflare Pages。

外观没有推倒重来。首页左栏、橙色导航、文章卡片、分类标签和友链页，都尽量保留了原来的 Joe3 风格。

## 一、迁移结果

先放一张结果表：

| 项目 | 结果 |
| --- | --- |
| 迁移文章 | 84 篇 |
| 原文格式 | Markdown 47 篇、Halo HTML 37 篇 |
| 转换的代码块 | 193 个 |
| 分类 / 标签 | 11 个分类、30 个标签 |
| 未挂分类的文章 | 5 篇，保留未分类状态 |

加上本文新增的 1 个分类和 3 个标签，目前站点共有 12 个分类、33 个标签。

84 篇文章的标题、正文、时间、分类、标签、封面和置顶信息都迁了过来。旧站每篇文章下方的浏览数、评论数和点赞数也写进了文章头部，作为迁移时的数据快照。

## 二、整体架构

迁移完成后的链路分五步：

1. **写作**：在本地 `source/_posts/` 写 Markdown；
2. **提交**：`git push` 到 GitHub 仓库的 `main` 分支；
3. **构建**：GitHub Actions 执行 `npm ci` 和 `hexo generate`，生成 `public/`；
4. **部署**：Wrangler 把 `public/` 和 `functions/` 发布到 Cloudflare Pages；
5. **访问**：访客经 EdgeOne 打开 Pages；页面里的统计请求由 `/api/stats` 交给 Pages Functions 读写 D1。

整个站点里，除了 `/api/stats` 这一个统计接口，其余页面都是构建时生成好的 HTML、CSS、JS 和图片。EdgeOne 负责域名入口和加速，Cloudflare Pages 提供静态页面和 Functions，D1 用来存全站的访问计数。

## 三、内容迁移：从 Halo JSON 到 Hexo 文章

### 1. 先导出，再转换

迁移的第一步是把旧站内容导出成 JSON：文章、页面、分类、标签和附件清单。原始数据留在 `data/halo/`，真正的转换由 `tools/migrate-halo.cjs` 完成，输出到 `source/_posts/`。这个脚本只在迁移阶段使用，不参与日常构建。

脚本主要做了这些事：

- 按 Halo 的分类 ID、标签 ID 查找显示名，写到 Hexo 的 front-matter；
- 优先使用旧数据里的 `slug`，清理非法字符；遇到重复 slug 时追加文章 ID 前缀；
- 发布时间取 `publishTime`，更新时间取 `lastModifyTime`，并保留封面、置顶、阅读/点赞/评论数等字段；
- 识别内容格式：以 `<` 开头的正文标记为 Halo HTML，共 37 篇；其余 47 篇按 Markdown 处理；
- 输出迁移报告，记录文章数量、代码块转换数量、缺失分类和重复 slug。

这里有两个细节值得记下来。

第一，分类在 Hexo 的写法容易踩坑。同一篇文章有多个**互相独立**的分类时，每个分类应各占一层内层列表，例如：

```yaml
categories:
  - - docker
  - - linux运维
```

如果直接写成一个列表，Hexo 可能把它们理解成父子分类，而不是两个并列分类。

第二，不是所有旧页面都能完整映射。有 2 篇文章引用的分类 ID 在分类数据里不存在，最终一共 5 篇落到了未分类。我没有硬造分类名，保留空分类状态，留给以后人工补。

### 2. HTML 文章和代码块

37 篇旧文章是 Halo 编辑器直接输出的 HTML。把这些正文整篇交给 Markdown 渲染器处理，容易改坏 HTML 里的结构。迁移时给它们加了 `raw_html: true`，并写了 `scripts/raw-html-posts.js`：渲染前先把正文换成占位符，渲染后再换回原始 HTML。

HTML 里的代码块是 `<pre><code class="language-...">` 结构，和 Hexo 主题的代码展示方式不一致。脚本用 `hexo-util` 的 `highlight()` 把 193 个代码块转成了 Hexo 的 `figure.highlight` 结构，再交给 Hexo 生成。这样处理后，代码里的空行、注释和行号都能正常保留。

### 3. 分类、标签和旧评论

`_config.yml` 里的 `category_map`、`tag_map` 负责给中文分类/标签生成原来的英文 URL。这次文章新增了「建站」分类和 Hexo、Cloudflare、GitHub 三个标签，所以也补了对应的映射。

旧站的评论没有迁过来。旧评论数量本来就不多，这次先把评论功能关掉，主题里的 Waline 配置入口仍然保留，以后想启用再配置服务端即可。

## 四、外观与前端：哪些东西真的在用

主题目录 `themes/joe3` 是从 Halo 的 Joe3 主题视觉迁移到 Hexo 的 EJS 重写版。站点外观仍然是：左侧作者和标签栏、橙色主题色、首页文章列表和右侧信息卡片。页脚、菜单、作者信息等功能开关统一放在根目录的 `_config.joe3.yml` 中，主题自带的默认配置不改，方便之后升级。

主题源码里带的库很多，但服务器只会发送模板实际引用的文件。目前页面真正加载的前端能力如下：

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

几个容易误会的地方：

- **搜索不是第三方插件。** 没有安装 Algolia、Meilisearch，也没有装 `hexo-generator-searchdb`。主题自带的 generator 在每次构建时把文章标题、URL 和正文摘要输出成 `search.json`，页面里的 `hexo-joe.js` 用 `fetch` 读取并做大小写不敏感的匹配。正文摘要会截取前 5000 个字符，避免搜索文件过大。
- **3D 标签云不是从 CDN 拉的服务。** `3dtag.min.js` 放在主题自己的 `source/lib/3dtag/` 下，只在侧栏标签启用时加载；页面还会保留一份静态标签列表，在移动端或脚本加载失败时显示。
- **代码高亮在构建期完成。** Hexo 生成 HTML 时已经输出高亮结构和行号，浏览器的 Clipboard.js 只负责「复制」按钮。
- **主题里有些库只是备用资源。** `source/lib/` 下还能看到 Swiper、Fancybox、lazysizes、APlayer、Prism 等库，但 `scripts.ejs` 没有引用它们，不能算当前启用的前端插件。评论（Waline）、PJAX、文章目录、音乐播放器、天气、一言、星空特效等当前也都关闭。

另外有两处外部请求：head 里从 `at.alicdn.com` 加载图标字体，侧栏还会请求 `v2.jinrishici.com/one.svg` 的每日诗句 SVG。配置里打开了 Mermaid，但只有在页面出现 `class="mermaid"` 时才会从 jsDelivr 按需加载；本文只是用文字步骤说明架构，并没有用到它。

迁移过程中还修了两个小问题：把站点 favicon 从作者头像中独立出来，换成单独的蝴蝶图标；移除了从 Halo 带过来的 GitHub 登录入口，静态博客不需要这个交互。

## 五、全站统计：Pages Functions + D1

换到静态站后，页面都是构建时生成的 HTML，全站的「总访问 / 总访客」需要一个独立的动态计数方案。

我没有再引入第三方统计服务，而是用 Cloudflare Pages 自带的 Functions 和 D1 做了一个很小的统计接口：

1. 页面加载时，`site-stats.js` 从浏览器 `localStorage` 读取访客 UUID；没有就生成一个 UUID 保存下来；
2. 前端把 UUID `POST` 到 `/api/stats`；
3. Pages Function 校验请求方法、JSON 格式、载荷大小和 UUID；如果是常见爬虫 UA，直接返回 204，不计数；
4. 普通访客会写入 `visitors` 表；只有新 UUID 才增加访客数（UV）；
5. 每次成功请求都会让访问量（PV）加一，然后从 D1 读回最新的 `pv`、`uv` 返回给页脚。

D1 里只有两张很小的表：

- `stats`：键值对，目前存 `pv`、`uv` 两个计数；
- `visitors`：保存访客 UUID 和首次出现时间。

为了保证页脚数字和旧站衔接，上线时保留了截图里的 **4,893 次访问 / 49 位访客** 作为初始基线，之后再按新访问累加。

需要说明的是：这个 UV 是「浏览器 UUID 去重」，不是严格的自然人统计。清理浏览器数据、换浏览器、开隐私窗口，都会被算成新访客；禁用 JavaScript 或统计接口失败的访问不会计入。函数不记录 IP，也不依赖第三方脚本，页面里只多了一个 `fetch('/api/stats')` 请求。

## 六、发布：一次 git push 之后发生了什么

发布由 `.github/workflows/deploy.yml` 完成：

- 推送到 `main`、提 PR、或者手动触发 `workflow_dispatch` 都会启动构建；
- build 任务使用 Ubuntu 和 Node 22，执行 `npm ci`、`npm run build`，再把 `public/` 作为 artifact 上传；
- deploy 任务只在非 PR 时执行，下载构建产物，用 Wrangler 4 发布到 Cloudflare Pages；
- Cloudflare 的 API Token 和账号 ID 存在 GitHub Secrets 里，仓库本身不保存密钥；
- Pages Functions 的 `functions/` 目录会随发布一起上传，D1 的数据库绑定名是 `STATS_DB`。

构建和部署是分开的两个 job。构建失败时不会动线上；也可以手动触发一次构建。PR 只跑构建、不发布，所以可以先看构建结果再合并。

本地预览只需要：

```bash
npm ci
npm run build
npm run serve
```

Hexo 会把页面生成到 `public/`，本地服务默认在 4000 端口。如果要本地调试 Functions，需要 Node 22.19 以上以及可用的 Wrangler/workerd 环境；CI 使用 Node 22，不依赖本机的 Node 版本。

EdgeOne 那侧只需要把源站指向 Cloudflare Pages 的生产地址，源站 Host、SNI 和证书按 Pages 的要求设置。这次我没有改动 EdgeOne 的配置，上线后如果遇到旧页面缓存，清理对应 URL 的缓存即可。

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

几个约定：

- 图片放到 `source/upload/`，正文用 `/upload/xxx.png` 引用；
- 分类和标签如果用了新名字，需要同时补 `_config.yml` 的 `category_map`、`tag_map`，这样生成的分类/标签 URL 才会是预期的英文 slug；
- 友链页的数据在 `source/_data/links.yml`，不改模板也能加友链；
- 菜单、作者、主题开关在 `_config.joe3.yml`；站点地址、固定链接、分页等全站配置在 `_config.yml`；
- 每次修改后本地 `npm run build` 检查一遍，`git commit`、`git push` 后等 Actions 完成部署；
- 要重置统计数字，可以在 Cloudflare 的 D1 控制台执行 SQL：

```sql
UPDATE stats SET value = 5000 WHERE key = 'pv';
UPDATE stats SET value = 60 WHERE key = 'uv';
```

如果要重新运行迁移脚本，一定要注意：**`tools/migrate-halo.cjs` 开始时会把 `source/_posts/` 下现有的 `.md` 全部清空再重新生成**，包括迁移之后新写的文章。重跑前先备份或提交，或者只把它当作一次性工具。

## 八、费用和免费额度

按当前 Cloudflare 官方文档（2026 年 12 月），这套静态博客的免费额度大致是这样：

- **Cloudflare Pages 静态资源**：请求免费，不按请求数收费；
- **Pages Functions / Workers**：与 Workers 共用额度，Free 计划每天 100,000 次请求，按账号合并计算；
- **D1 Free**：每天 5,000,000 行读取、100,000 行写入，总存储 5GB；
- **超额之后**：免费计划不会自动升级到付费计划；Workers 超额请求会被拒绝（错误码 1027），D1 超额后查询会失败，是否升级由账户所有者决定；
- 如升级到 Workers Paid，起价 5 美元/月，包含每月 1,000 万次请求和 3,000 万 CPU 毫秒；D1 付费计划同样有更高的月度读取、写入和存储额度。

具体数字以官方计费页为准：[Pages Functions 计费](https://developers.cloudflare.com/pages/functions/pricing/)、[Workers 计费](https://developers.cloudflare.com/workers/platform/pricing/)、[D1 计费](https://developers.cloudflare.com/d1/platform/pricing/)。

GitHub 这边，公开仓库使用标准 runner 一般不计 Action 费用；如果以后把仓库改成私有，GitHub Free 每月会包含一定计算额度，超出后按用量计费，规则见 [GitHub Actions 计费文档](https://docs.github.com/en/billing/concepts/product-billing/github-actions)。

这次统计接口每次访问只写 1 行（老访客）或 3 行（新访客），读几行计数，没有记录 IP，也没有图片或大数据存储。以个人博客的访问量来说，离每日 10 万次请求的免费线还有很大距离。

## 九、还没做好的地方

- 旧站评论没有迁移，评论区目前关闭；
- 「关于」页仍是主题的默认占位内容，后续可以再单独写；
- 有 5 篇文章保留未分类状态；
- 旧站每篇文章的浏览数是迁移时的快照，不会继续增长；现在实时更新的是全站 PV/UV；
- 本地调试 Functions 需要 Node 22.19+，而且迁移脚本会清空文章目录，这两点操作时都要留意。

除此之外，文章、归档、分类、标签、搜索、友链和统计都已经跑起来了。这个博客从「Halo 服务端常驻」变成了「Git 提交后自动发布的静态站」，日常只用写 Markdown 和提交，维护面小了很多。

本文是迁移后新写的第 85 篇文章，也顺便当作一次发布链路的复测。之后如果有新的改动，再回来补记录。
