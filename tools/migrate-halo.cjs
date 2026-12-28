#!/usr/bin/env node
/**
 * 将 data/halo 下的 Halo 2 导出转换为 Hexo 的 source/_posts。
 * 仅在迁移时使用，生成的 Markdown 才是仓库里的发布内容。
 */
const fs = require('fs');
const path = require('path');
const { highlight } = require('hexo-util');
const { decode } = require('entities');
const yaml = require('js-yaml');

const root = path.resolve(__dirname, '..');
const dataDir = path.join(root, 'data', 'halo');
const postsDir = path.join(dataDir, 'posts');
const outDir = path.join(root, 'source', '_posts');

const loadJson = file => JSON.parse(fs.readFileSync(path.join(dataDir, file), 'utf8'));
const categories = loadJson('categories.json').items;
const tags = loadJson('tags.json').items;

const categoryById = new Map(categories.map(c => [c.metadata.name, c.spec.displayName]));
const tagById = new Map(tags.map(t => [t.metadata.name, t.spec.displayName.trim()]));

fs.mkdirSync(outDir, { recursive: true });
for (const name of fs.readdirSync(outDir)) {
  if (name.endsWith('.md')) fs.unlinkSync(path.join(outDir, name));
}

const report = {
  generatedAt: new Date().toISOString(),
  total: 0,
  html: 0,
  markdown: 0,
  fallbackCategory: [],
  unknownCategory: [],
  unknownTag: [],
  highlightedCodeBlocks: 0,
  duplicateSlugs: []
};
const seenSlugs = new Set();

/**
 * 旧站使用的是 Halo 的代码块，导出为 HTML 后是 <pre><code class="language-xxx">。
 * 直接用 Markdown 渲染时，代码里的空行和注释会被误解析；这里改为调用 Hexo
 * 自带的 highlight，生成与 Markdown 文章一致的 figure.highlight 结构，
 * 从而套用 Joe3 的代码标题、行号、配色与复制按钮。
 */
const renderCodeBlocks = html => html.replace(
  /<pre>\s*<code(?:\s+class="([^"]*)")?>([\s\S]*?)<\/code>\s*<\/pre>/g,
  (_match, className, body) => {
    const language = /(?:^|\s)language-([\w-]+)/.exec(className || '');
    report.highlightedCodeBlocks++;
    return highlight(decode(body).replace(/\n+$/, ''), {
      lang: language ? language[1] : 'plaintext',
      tab: '  '
    });
  }
);

for (const file of fs.readdirSync(postsDir).filter(f => f.endsWith('.json')).sort()) {
  const post = JSON.parse(fs.readFileSync(path.join(postsDir, file), 'utf8'));
  const spec = post.spec;
  const raw = String(post.content && post.content.raw || '').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  let slug = String(spec.slug || post.metadata.name).trim();
  if (!slug || /[\\/:*?"<>|]/.test(slug)) slug = post.metadata.name;
  if (seenSlugs.has(slug)) {
    report.duplicateSlugs.push(slug);
    slug = `${slug}-${post.metadata.name.slice(0, 8)}`;
  }
  seenSlugs.add(slug);

  const cats = [];
  for (const id of spec.categories || []) {
    if (!categoryById.has(id)) {
      report.unknownCategory.push({ slug, id });
      continue;
    }
    const category = categoryById.get(id);
    if (!cats.includes(category)) cats.push(category);
  }
  if (!cats.length) {
    report.fallbackCategory.push(slug);
  }
  const postTags = [];
  for (const id of spec.tags || []) {
    if (!tagById.has(id)) {
      report.unknownTag.push({ slug, id });
      continue;
    }
    const tag = tagById.get(id);
    if (tag && !postTags.includes(tag)) postTags.push(tag);
  }

  const published = spec.publishTime || post.status && post.status.lastModifyTime || post.metadata.creationTimestamp;
  const updated = post.status && post.status.lastModifyTime || published;
  const front = {
    title: spec.title,
    date: published,
    updated
  };
  // Each inner array is an independent Hexo category. A flat array would be
  // interpreted by Hexo as a parent > child hierarchy.
  if (cats.length) front.categories = cats.map(category => [category]);
  if (postTags.length) front.tags = postTags;
  // 旧站在没有单独封面时使用统一的默认封面；这里显式写入，保持首页效果一致。
  front.cover = spec.cover || '/upload/zhuye2.jpg';
  if (spec.pinned) front.sticky = 1;
  // 保留 Halo 已有的阅读/评论/点赞统计，让首页列表与旧站一致。
  // 不叫 comments，避免和 Hexo 的“是否开启评论”字段冲突。
  const haloStats = post.stats || {};
  front.views = Number(haloStats.visit) || 0;
  front.comments_count = Number(haloStats.comment) || 0;
  front.likes = Number(haloStats.upvote) || 0;

  const isHtml = raw.trimStart().startsWith('<');
  if (isHtml) report.html++;
  else report.markdown++;
  // Halo 的部分文章保存的是整篇 HTML。若交给 Markdown 渲染器，代码块中的
  // 空行和 "#" 注释会被误解析；用标记让 scripts/raw-html-posts.js 原样输出。
  if (isHtml) front.raw_html = true;
  report.total++;

  const content = isHtml ? renderCodeBlocks(raw) : raw;
  const output = `---\n${yaml.dump(front, { lineWidth: -1, noRefs: true, quotingType: '"' })}---\n\n${content.trimEnd()}\n`;
  fs.writeFileSync(path.join(outDir, `${slug}.md`), output, 'utf8');
}

fs.writeFileSync(path.join(dataDir, 'migration-report.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
