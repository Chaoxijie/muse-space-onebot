ALTER TABLE control_config ADD COLUMN dice_next_tiktoh_percent INTEGER NOT NULL DEFAULT 20;
--> statement-breakpoint
ALTER TABLE control_config ADD COLUMN dice_next_test_percent INTEGER NOT NULL DEFAULT 10;
--> statement-breakpoint
ALTER TABLE control_config ADD COLUMN dice_next_qingqi1_percent INTEGER NOT NULL DEFAULT 60;
--> statement-breakpoint
ALTER TABLE control_config ADD COLUMN dice_next_qingqi2_percent INTEGER NOT NULL DEFAULT 10;
