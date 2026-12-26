ALTER TABLE control_config ADD COLUMN fast_chat_enabled INTEGER NOT NULL DEFAULT 1;
--> statement-breakpoint
ALTER TABLE control_config ADD COLUMN fast_chat_primary_model TEXT NOT NULL DEFAULT 'THUDM/GLM-4-9B-0414';
--> statement-breakpoint
ALTER TABLE control_config ADD COLUMN fast_chat_backup_model TEXT NOT NULL DEFAULT 'Qwen/Qwen2.5-7B-Instruct';
