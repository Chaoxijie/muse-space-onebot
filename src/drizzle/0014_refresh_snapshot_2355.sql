-- 示例。
-- 插件 29 个开 9 个（原 8 个 + 角色自拍），其余复刻插件关；
-- 欢迎示例群B关、退群示例群B暂停，其余群开；冷场开；
-- 幽灵冷却 5 分钟、日上限 15、骰子初始 10%。
UPDATE control_config SET
  ghost_cooldown_minutes = 5,
  ghost_daily_limit = 15,
  dice_initial_percent = 10,
  cold_topic_enabled = 1,
  welcome_tiktoh = 1,
  welcome_test = 1,
  welcome_qingqi1 = 1,
  welcome_qingqi2 = 0,
  farewell_tiktoh = 1,
  farewell_test = 1,
  farewell_qingqi1 = 1,
  farewell_qingqi2 = 0,
  plugin_link_parse = 1,
  plugin_toolkit = 1,
  plugin_games = 1,
  plugin_feedback = 1,
  plugin_memory_extract = 1,
  plugin_welcome_farewell = 1,
  plugin_ghost_dice = 1,
  plugin_meme_pack = 0,
  plugin_group_daily = 0,
  plugin_roulette = 0,
  plugin_slang_learn = 0,
  plugin_mood_chat = 0,
  plugin_yejing = 0,
  plugin_humanlike = 0,
  plugin_elf_rpg = 0,
  plugin_virtual_world = 0,
  plugin_song_request = 0,
  plugin_points_checkin = 0,
  plugin_ad_recall = 0,
  plugin_group_image_gen = 0,
  plugin_lottery_guess = 0,
  plugin_character_selfie = 1,
  plugin_rss_subscribe = 0,
  plugin_bilibili_subscribe = 0,
  plugin_raise_cat = 0,
  plugin_multi_voice_tts = 0,
  plugin_nasa_daily = 0,
  plugin_knowledge_faq = 0
WHERE id = 1;
--> statement-breakpoint
-- 回复文字 80% / 语音 20%，聊天约束冷却 5 分钟、日上限 15 与控制面一致。
UPDATE chat_constraints SET
  cooldown_minutes = 5,
  daily_active_limit = 15,
  voice_reply_percent = 20
WHERE id = 1;
--> statement-breakpoint
-- inbox 积压 0（23:55 核对值），覆盖此前清理记录里的剩余数；
-- 清理条数/时间/说明保留不动，只更新剩余积压。
INSERT INTO inbox_state (id, backlog) VALUES (1, 0)
ON CONFLICT(id) DO UPDATE SET backlog = 0;
