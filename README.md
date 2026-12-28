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

推送到 `main` 分支后，GitHub Actions（`.github/workflows/deploy.yml`）会在 Linux 上重新安装依赖、生成 `public/`，再用 Wrangler 上传到 Cloudflare Pages 项目 `dyxa-blog`。

需要在 GitHub 仓库 Settings → Secrets and variables → Actions 配置：

| Secret | 说明 |
| --- | --- |
| `CLOUDFLARE_API_TOKEN` | 具备该账号 Cloudflare Pages 编辑权限的 API Token |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare 账号 ID |

两个值已在本仓库创建时配置好。Token 只保存在 GitHub Secrets 中，仓库里没有任何密钥。也可以在 Actions 页面手动点击 `workflow_dispatch` 重新部署。

## 目录说明

```text
source/_posts/       84 篇迁移后的文章（JSON 导出转换来的 HTML 文章也在这里）
source/links/        友链页
source/about/        关于页
source/upload/       文章与页面用到的图片、视频
themes/joe3/         Joe3 主题（含为迁移做的样式覆盖）
scripts/raw-html-posts.js   防止旧 Halo HTML 文章被 Markdown 误渲染
tools/migrate-halo.cjs      一次性迁移脚本（需要 data/halo 原始导出）
data/halo/           旧 Halo 原始导出，仅本地保留，已被 .gitignore 排除
.qa/                 迁移时本地截图与检查产物，不进入仓库
```

## 迁移说明

- **统计**：旧站每篇文章的阅读、评论、点赞数字保留在 front matter 的 `views` / `comments_count` / `likes`，首页卡片显示阅读数。这是迁移时的快照，纯静态站不再实时累加。
- **评论**：原站只有 1 条评论，旧的 Halo 评论组件未带入；主题默认关闭评论，因此目前没有评论功能。
- **搜索**：使用主题内置本地搜索（构建时生成 `search.json`，无需外部服务）。
- **代码块**：旧 Halo 文章中的 HTML 代码块已在迁移时转换为 Hexo 的高亮结构；代码标题、行号、复制按钮由主题脚本补上。
- **无法确认归属的旧分类**：5 篇文章在 Halo 导出中没有可解析的分类（其中 2 篇指向已不存在的分类 id）；为避免误分类，保持未分类，可后续在 front matter 自行补上。
- **Node 版本**：本地已验证 Node 18/20；CI 使用 Node 22。

## 域名与 HTTPS

腾讯 EdgeOne 继续负责域名加速。切换时把站点源站改为 `https://dyxa-blog.pages.dev`（HTTPS，回源 Host 使用 `dyxa-blog.pages.dev`），待验证通过后再切换 DNS/CNAME 或 EdgeOne 的接入记录。Cloudflare Pages 自带的 `pages.dev` 证书可直接使用。具体 EdgeOne 侧操作由站长完成。
