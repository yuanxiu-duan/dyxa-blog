(function () {
  'use strict';

  var root = document.getElementById('site-stats');
  if (!root) return;

  var pvEl = root.querySelector('[data-site-stats="pv"]');
  var uvEl = root.querySelector('[data-site-stats="uv"]');
  if (!pvEl || !uvEl) return;

  var STORAGE_KEY = 'dyxa-blog-visitor-id';
  var UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

  function createId() {
    var cryptoApi = window.crypto || window.msCrypto;
    if (cryptoApi && typeof cryptoApi.randomUUID === 'function') {
      return cryptoApi.randomUUID();
    }
    if (!cryptoApi || typeof cryptoApi.getRandomValues !== 'function') return '';
    var bytes = new Uint8Array(16);
    cryptoApi.getRandomValues(bytes);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    var hex = Array.prototype.map.call(bytes, function (byte) {
      return ('0' + byte.toString(16)).slice(-2);
    }).join('');
    return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
  }

  function formatNumber(value) {
    return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  var visitorId = '';
  try {
    visitorId = window.localStorage.getItem(STORAGE_KEY) || '';
    if (!UUID_RE.test(visitorId)) {
      visitorId = createId();
      if (visitorId) window.localStorage.setItem(STORAGE_KEY, visitorId);
    }
  } catch (error) {
    // 隐私模式等禁用 localStorage 的场景下仍可用会话内随机 ID 计入本次访问。
    visitorId = createId();
  }
  if (!UUID_RE.test(visitorId)) return;

  fetch('/api/stats', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ visitorId: visitorId }),
    credentials: 'omit',
    cache: 'no-store'
  })
    .then(function (response) {
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return response.json();
    })
    .then(function (data) {
      if (!Number.isInteger(data.pv) || !Number.isInteger(data.uv)) return;
      pvEl.textContent = formatNumber(data.pv);
      uvEl.textContent = formatNumber(data.uv);
      root.hidden = false;
    })
    .catch(function () {
      // D1 未绑定或接口临时失败时保持隐藏，不影响页面其余内容。
    });
})();
