CREATE TABLE memory_entries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  scope TEXT NOT NULL,
  target TEXT NOT NULL,
  category TEXT NOT NULL,
  content TEXT NOT NULL,
  evidence TEXT,
  status TEXT NOT NULL,
  source TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX memory_entries_dedupe ON memory_entries (scope, target, content);
