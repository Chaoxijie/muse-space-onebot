CREATE TABLE feedback_entries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT NOT NULL,
  issue TEXT NOT NULL,
  reporter TEXT NOT NULL,
  reported_time TEXT NOT NULL,
  status TEXT NOT NULL,
  note TEXT,
  source TEXT,
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX feedback_entries_dedupe ON feedback_entries (date, issue, reporter, reported_time);
