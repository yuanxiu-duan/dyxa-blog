const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const BOT_RE = /bot|crawler|spider|crawl|slurp|bingpreview|headlesschrome|lighthouse|facebookexternalhit|curl\/|wget\/|python-requests|go-http-client|okhttp/i;

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff'
    }
  });
}

export async function onRequest({ request, env }) {
  if (request.method !== 'POST') {
    return jsonResponse({ error: 'method_not_allowed' }, 405);
  }

  const contentType = (request.headers.get('content-type') || '').toLowerCase();
  if (!contentType.startsWith('application/json')) {
    return jsonResponse({ error: 'unsupported_media_type' }, 415);
  }

  const declaredLength = Number(request.headers.get('content-length') || 0);
  if (declaredLength > 512) {
    return jsonResponse({ error: 'payload_too_large' }, 413);
  }

  // 浏览器自动化、爬虫和命令行工具的访问不计入统计。
  if (BOT_RE.test(request.headers.get('user-agent') || '')) {
    return new Response(null, { status: 204 });
  }

  if (!env.STATS_DB) {
    console.error('site-stats: STATS_DB binding is missing');
    return jsonResponse({ error: 'stats_unavailable' }, 503);
  }

  let payload;
  try {
    payload = await request.json();
  } catch {
    return jsonResponse({ error: 'invalid_json' }, 400);
  }

  const visitorId = typeof payload?.visitorId === 'string' ? payload.visitorId.toLowerCase() : '';
  if (!UUID_RE.test(visitorId)) {
    return jsonResponse({ error: 'invalid_visitor_id' }, 400);
  }

  try {
    // 首次见到这个浏览器时插入 visitors；冲突时不产生一条新访客。
    const inserted = await env.STATS_DB
      .prepare('INSERT OR IGNORE INTO visitors (id) VALUES (?)')
      .bind(visitorId)
      .run();
    const isNewVisitor = Number(inserted?.meta?.changes || 0) > 0;

    const updates = [
      env.STATS_DB.prepare("UPDATE stats SET value = value + 1 WHERE key = 'pv'")
    ];
    if (isNewVisitor) {
      updates.push(env.STATS_DB.prepare("UPDATE stats SET value = value + 1 WHERE key = 'uv'"));
    }
    await env.STATS_DB.batch(updates);

    const { results = [] } = await env.STATS_DB
      .prepare("SELECT key, value FROM stats WHERE key IN ('pv', 'uv')")
      .all();
    const counts = Object.fromEntries(results.map((row) => [row.key, Number(row.value)]));
    if (!Number.isFinite(counts.pv) || !Number.isFinite(counts.uv)) {
      console.error('site-stats: stats table is not initialized');
      return jsonResponse({ error: 'stats_unavailable' }, 503);
    }

    return jsonResponse({ pv: counts.pv, uv: counts.uv });
  } catch (error) {
    console.error('site-stats: database error', error?.message || String(error));
    return jsonResponse({ error: 'stats_unavailable' }, 503);
  }
}
