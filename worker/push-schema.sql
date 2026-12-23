-- D1 database kyiv-frontline-push. One row for each followed place of each phone.
CREATE TABLE IF NOT EXISTS places (
  token TEXT NOT NULL,
  id INTEGER NOT NULL,
  lang TEXT NOT NULL,
  area TEXT NOT NULL,
  grp TEXT NOT NULL,
  name TEXT NOT NULL,
  lead INTEGER,
  changes INTEGER NOT NULL,
  PRIMARY KEY (token, id)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS places_area ON places (area, grp);
CREATE TABLE IF NOT EXISTS plans (
  area TEXT PRIMARY KEY,
  confirmed TEXT NOT NULL,
  pending TEXT,
  emergency_at INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS outbox (id INTEGER PRIMARY KEY, body TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS receipts (id INTEGER PRIMARY KEY, body TEXT NOT NULL, due INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, at INTEGER NOT NULL);
