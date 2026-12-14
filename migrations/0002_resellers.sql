-- Resellers: each has a login and sees/activates only the cards assigned to them.
CREATE TABLE IF NOT EXISTS resellers (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT NOT NULL,
  phone       TEXT,
  username    TEXT NOT NULL UNIQUE,            -- lowercase login ID
  pass_salt   TEXT NOT NULL,
  pass_hash   TEXT NOT NULL,                   -- sha256(salt + ":" + password), password is system-generated
  active      INTEGER NOT NULL DEFAULT 1,
  created_at  INTEGER NOT NULL
);
ALTER TABLE cards ADD COLUMN reseller_id INTEGER REFERENCES resellers(id);
ALTER TABLE shops ADD COLUMN reseller_id INTEGER REFERENCES resellers(id);
CREATE INDEX IF NOT EXISTS cards_reseller ON cards(reseller_id);
CREATE INDEX IF NOT EXISTS shops_reseller ON shops(reseller_id);
