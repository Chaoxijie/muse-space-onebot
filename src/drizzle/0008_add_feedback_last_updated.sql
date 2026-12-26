CREATE TABLE feedback_meta (
  id INTEGER PRIMARY KEY,
  last_updated_at INTEGER
);
--> statement-breakpoint
INSERT INTO feedback_meta (id, last_updated_at)
SELECT 1, MAX(created_at) FROM feedback_entries;
