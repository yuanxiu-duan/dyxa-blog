# 元修的个人博客

由原来的 Halo 站点迁移而来的静态博客：**Hexo 7 + Joe3 主题 + GitHub 仓库 + Cloudflare Pages**。

- 线上预览：<https://dyxa-blog.pages.dev>
- 目标正式域名：<https://blog.dyxa.top>（腾讯 EdgeOne 加速，由站长在 EdgeOne 侧指向上面的 Pages 地址）
- 文章：84 篇；样式：Joe3（保留首页左栏、橙色导航、友链页与文章卡片等原站外观）

## 日常写作

文章都在 `source/_posts/`，一篇一个 Markdown 文件。新建文章示例：

```markdown
---
title: 文章标题
date: 2026-12-28 15:30:00
categories:
  - 运维
tags:
  - linux
cover: /upload/zhuye2.jpg
---

正文……
```

- 封面不写时不会自动套图；旧站文章迁移时已写入 `cover: /upload/zhuye2.jpg`。
- 分类请写中文名（`运维`、`前端开发` 等），`_config.yml` 的 `category_map` 会生成原来的英文 URL。
- 图片放到 `source/upload/`，正文用 `/upload/xxx.png` 引用。
- 保存后本地运行 `npm run build` 会生成到 `public/`，再 `git push` 即自动发布。**不需要把 `public/` 提交进仓库**。

```powershell
npm ci
npm run build
npm run serve      # 本地预览 http://localhost:4000
```

## 自动发布

推送到 `main` 分支后，GitHub Actions（`.github/workflows/deploy.yml`）会在 Linux 上重新安装依赖、生成 `public/`，再用 Wrangler 上传到 Cloudflare Pages 项目 `dyxa-blog`。仓库根目录的 `functions/` 会随静态资源一起上传，作为 Pages Functions 运行。

需要在 GitHub 仓库 Settings → Secrets and variables → Actions 配置：

| Secret | 说明 |
| --- | --- |
| `CLOUDFLARE_API_TOKEN` | 具备该账号 Cloudflare Pages 编辑权限的 API Token |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare 账号 ID |

两个值已在本仓库创建时配置好。Token 只保存在 GitHub Secrets 中，仓库里没有任何密钥。也可以在 Actions 页面手动点击 `workflow_dispatch` 重新部署。

## 全站统计

页脚的“总访问 / 总访客”由 Cloudflare Pages Functions + D1 自行记录，不加载第三方统计脚本。

- 接口：`POST /api/stats`（`functions/api/stats.js`），只接受带 UUID 的 JSON。按浏览器 User-Agent 过滤机器流量（如 HeadlessChrome、curl、常见爬虫），不记录 IP。
- 计数：每次成功请求 PV +1；浏览器首次出现的访客 UUID 令 UV +1，同一浏览器刷新只加 PV。
- 前端：`themes/joe3/source/js/site-stats.js` 在 `localStorage` 的 `dyxa-blog-visitor-id` 中保存 UUID。清空站点数据、隐身窗口或换设备会被视为新访客；接口失败时页脚统计保持隐藏。
- 开关：`_config.joe3.yml` 的 `footer.stats: true`，设为 `false` 即同时关闭页脚统计块和上报脚本。
- 数据库：Pages 项目 `dyxa-blog` 在 production / preview 环境分别通过 `STATS_DB` 绑定 `dyxa-blog-stats` / `dyxa-blog-stats-preview`。表结构见 `migrations/0001_site_stats.sql`，新建环境时执行一次即可。
- 历史基数：上线时生产库写入了原截图里的 PV 4,893、UV 49，之后从这两个数继续累加。需要重置或校正时，可在 Cloudflare 控制台直接修改生产库 `stats` 表的 `pv`、`uv` 两行。
- 本地验证：日常写作只需 `npm run build`；如需本地运行 Functions，需要 Node ≥ 22.19 和可用的 Wrangler/workerd 运行环境。CI 使用 Node 22 构建并通过 Wrangler 部署，不依赖本机环境。

## 目录说明

```text
source/_posts/       84 篇迁移后的文章（JSON 导出转换来的 HTML 文章也在这里）
source/links/        友链页
source/about/        关于页
source/upload/       文章与页面用到的图片、视频
themes/joe3/         Joe3 主题（含为迁移做的样式覆盖）
functions/           Cloudflare Pages Functions（全站统计接口）
migrations/          D1 数据库表结构
scripts/raw-html-posts.js   防止旧 Halo HTML 文章被 Markdown 误渲染
tools/migrate-halo.cjs      一次性迁移脚本（需要 data/halo 原始导出）
data/halo/           旧 Halo 原始导出，仅本地保留，已被 .gitignore 排除
.qa/                 迁移时本地截图与检查产物，不进入仓库
```

## 迁移说明

- **文章旧统计**：旧站每篇文章的阅读、评论、点赞数字保留在 front matter 的 `views` / `comments_count` / `likes`，首页卡片显示阅读数。这是迁移时的快照，纯静态站不再实时累加；全站实时统计见上一节“全站统计”。
- **评论**：原站只有 1 条评论，旧的 Halo 评论组件未带入；主题默认关闭评论，因此目前没有评论功能。
- **搜索**：使用主题内置本地搜索（构建时生成 `search.json`，无需外部服务）。
- **代码块**：旧 Halo 文章中的 HTML 代码块已在迁移时转换为 Hexo 的高亮结构；代码标题、行号、复制按钮由主题脚本补上。
- **无法确认归属的旧分类**：5 篇文章在 Halo 导出中没有可解析的分类（其中 2 篇指向已不存在的分类 id）；为避免误分类，保持未分类，可后续在 front matter 自行补上。
- **Node 版本**：静态构建已在本机 Node 18 上验证可用；Pages Functions 本地预览和 Wrangler 4 需要 Node ≥ 22.19；CI 使用 Node 22。

## 域名与 HTTPS

腾讯 EdgeOne 继续负责域名加速。切换时把站点源站改为 `https://dyxa-blog.pages.dev`（HTTPS，回源 Host 使用 `dyxa-blog.pages.dev`），待验证通过后再切换 DNS/CNAME 或 EdgeOne 的接入记录。Cloudflare Pages 自带的 `pages.dev` 证书可直接使用。具体 EdgeOne 侧操作由站长完成。
