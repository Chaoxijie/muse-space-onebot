CREATE TABLE chat_constraints (
  id INTEGER PRIMARY KEY,
  cooldown_minutes INTEGER NOT NULL,
  daily_active_limit INTEGER NOT NULL,
  group_reply_max_chars INTEGER NOT NULL,
  same_person_same_question_once INTEGER NOT NULL,
  night_quiet_enabled INTEGER NOT NULL,
  night_start TEXT NOT NULL,
  night_end TEXT NOT NULL,
  mention_no_delay INTEGER NOT NULL,
  link_parse_no_delay INTEGER NOT NULL,
  anti_repeat_window_minutes INTEGER NOT NULL,
  anti_repeat_trigger_limit INTEGER NOT NULL,
  anti_repeat_mute_minutes INTEGER NOT NULL,
  recent_reply_dedupe_count INTEGER NOT NULL,
  updated_at INTEGER
);
