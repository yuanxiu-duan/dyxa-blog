-- 全站访问量（PV）和访客数（UV）统计。
-- 每个新的 Cloudflare D1 数据库执行一次即可；生产历史基数由部署时手动写入。

CREATE TABLE IF NOT EXISTS stats (
  key TEXT PRIMARY KEY,
  value INTEGER NOT NULL DEFAULT 0 CHECK (value >= 0)
);

CREATE TABLE IF NOT EXISTS visitors (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT OR IGNORE INTO stats (key, value) VALUES ('pv', 0), ('uv', 0);
