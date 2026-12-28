const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { countWords, readingTime } = require('./lib/wordcount');
const { pickRelated } = require('./lib/related');

const assetVersionCache = new Map();

hexo.extend.helper.register('joe_asset_version', function (assetPath) {
  const relativePath = String(assetPath || '').replace(/^\/+/, '');
  const filePath = path.join(hexo.theme_dir, 'source', relativePath);
  if (!assetVersionCache.has(filePath)) {
    const hash = crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex').slice(0, 10);
    assetVersionCache.set(filePath, hash);
  }
  return assetVersionCache.get(filePath);
});

hexo.extend.helper.register('joe_wordcount', function (content) {
  return countWords(content);
});

hexo.extend.helper.register('joe_reading_time', function (content) {
  return readingTime(countWords(content));
});

hexo.extend.helper.register('joe_related', function (post, count) {
  const theme = hexo.theme.config;
  if (!theme.related_posts || theme.related_posts.enable === false) return [];
  const n = count || theme.related_posts.count || 3;
  return pickRelated(post, hexo.locals.get('posts').data || hexo.locals.get('posts'), n);
});
