-- Review cards database (Cloudflare D1)
CREATE TABLE IF NOT EXISTS shops (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT NOT NULL,
  place_id      TEXT,
  review_url    TEXT,
  product       TEXT NOT NULL DEFAULT 'B',      -- B = ready-made page, C = custom page
  page_url      TEXT,                           -- Option C: the client's custom page
  phone         TEXT, whatsapp TEXT, instagram TEXT, facebook TEXT,
  address       TEXT, sells TEXT, upi_id TEXT, color TEXT,
  setup_token   TEXT UNIQUE, setup_expires INTEGER,
  reseller_id   INTEGER,                        -- shop created by a reseller (NULL = owner)
  created_at    INTEGER NOT NULL, updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS cards (
  code          TEXT PRIMARY KEY,               -- '0001'
  shop_id       INTEGER REFERENCES shops(id),
  status        TEXT NOT NULL DEFAULT 'blank',  -- blank | active | off
  scans         INTEGER NOT NULL DEFAULT 0,
  reseller_id   INTEGER,                        -- card given to a reseller (NULL = owner's stock)
  created_at    INTEGER NOT NULL, activated_at INTEGER, last_scan_at INTEGER
);
CREATE INDEX IF NOT EXISTS cards_shop ON cards(shop_id);
CREATE TABLE IF NOT EXISTS auth_fails (ip TEXT NOT NULL, ts INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS auth_fails_ip ON auth_fails(ip, ts);
CREATE TABLE IF NOT EXISTS resellers (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT NOT NULL,
  phone       TEXT,
  username    TEXT NOT NULL UNIQUE,
  pass_salt   TEXT NOT NULL,
  pass_hash   TEXT NOT NULL,
  active      INTEGER NOT NULL DEFAULT 1,
  created_at  INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS cards_reseller ON cards(reseller_id);
CREATE INDEX IF NOT EXISTS shops_reseller ON shops(reseller_id);
