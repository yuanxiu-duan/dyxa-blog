/* global hexo */
'use strict';

// Halo 中有两类文章：Markdown 与整篇 HTML。整篇 HTML 的代码块里常有空行，
// hexo-renderer-marked 会把空行后的 "# 注释" 当成 Markdown 标题，导致正文损坏。
// 在前置过滤器里换成占位符，让 Markdown 渲染器没有机会改动原文，渲染后再换回。
const PLACEHOLDER = '<!-- hexo:raw-html-post -->';

function isRawHtml(data) {
  return data && data.raw_html === true;
}

hexo.extend.filter.register('before_post_render', data => {
  if (!isRawHtml(data)) return data;
  data._rawHtmlContent = data.content;
  data.content = PLACEHOLDER;
  return data;
}, 1);

hexo.extend.filter.register('after_post_render', data => {
  if (!isRawHtml(data) || typeof data._rawHtmlContent !== 'string') return data;
  data.content = data._rawHtmlContent;
  // excerpt 过滤器会先于本钩子跑；让归档/摘要继续有完整内容可用。
  data.excerpt = '';
  data.more = data.content;
  return data;
}, 9999);
