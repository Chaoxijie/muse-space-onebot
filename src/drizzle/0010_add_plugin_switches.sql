ALTER TABLE control_config ADD COLUMN plugin_link_parse INTEGER NOT NULL DEFAULT 1;
--> statement-breakpoint
ALTER TABLE control_config ADD COLUMN plugin_toolkit INTEGER NOT NULL DEFAULT 1;
--> statement-breakpoint
ALTER TABLE control_config ADD COLUMN plugin_games INTEGER NOT NULL DEFAULT 1;
--> statement-breakpoint
ALTER TABLE control_config ADD COLUMN plugin_feedback INTEGER NOT NULL DEFAULT 1;
--> statement-breakpoint
ALTER TABLE control_config ADD COLUMN plugin_memory_extract INTEGER NOT NULL DEFAULT 1;
--> statement-breakpoint
ALTER TABLE control_config ADD COLUMN plugin_welcome_farewell INTEGER NOT NULL DEFAULT 1;
--> statement-breakpoint
ALTER TABLE control_config ADD COLUMN plugin_ghost_dice INTEGER NOT NULL DEFAULT 1;
