CREATE TABLE control_config (
  id INTEGER PRIMARY KEY,
  ghost_cooldown_minutes INTEGER NOT NULL,
  ghost_daily_limit INTEGER NOT NULL,
  dice_initial_percent INTEGER NOT NULL,
  cold_topic_enabled INTEGER NOT NULL,
  welcome_tiktoh INTEGER NOT NULL,
  welcome_test INTEGER NOT NULL,
  welcome_qingqi1 INTEGER NOT NULL,
  welcome_qingqi2 INTEGER NOT NULL,
  farewell_tiktoh INTEGER NOT NULL,
  farewell_test INTEGER NOT NULL,
  farewell_qingqi1 INTEGER NOT NULL,
  farewell_qingqi2 INTEGER NOT NULL,
  updated_at INTEGER
);
--> statement-breakpoint
UPDATE chat_constraints SET cooldown_minutes = 5, daily_active_limit = 15 WHERE id = 1;
