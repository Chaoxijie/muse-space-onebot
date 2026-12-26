CREATE TABLE inbox_state (
  id INTEGER PRIMARY KEY,
  backlog INTEGER,
  cleared_count INTEGER,
  last_cleared_at INTEGER,
  last_note TEXT
);
