// OneBot 功能面板的数据由服务端 action 直接返回（示例）。
// 持久化四类数据：用户手动调节的「聊天约束」数值（单行，id=1）、
// 「群反馈每日汇总」收集到的真实反馈条目（feedback_entries）、
// 「记忆系统」模块的记忆条目（memory_entries，示例），
// 以及控制面开关/滑杆配置（control_config，示例）。
// 改完后由用户告诉Muse同步到 relay 配置，面板本身不直接控制机器人。

import { integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const chatConstraints = sqliteTable("chat_constraints", {
  id: integer("id").primaryKey(),
  cooldownMinutes: integer("cooldown_minutes").notNull(),
  dailyActiveLimit: integer("daily_active_limit").notNull(),
  groupReplyMaxChars: integer("group_reply_max_chars").notNull(),
  samePersonSameQuestionOnce: integer("same_person_same_question_once", {
    mode: "boolean",
  }).notNull(),
  nightQuietEnabled: integer("night_quiet_enabled", { mode: "boolean" }).notNull(),
  nightStart: text("night_start").notNull(),
  nightEnd: text("night_end").notNull(),
  mentionNoDelay: integer("mention_no_delay", { mode: "boolean" }).notNull(),
  linkParseNoDelay: integer("link_parse_no_delay", { mode: "boolean" }).notNull(),
  antiRepeatWindowMinutes: integer("anti_repeat_window_minutes").notNull(),
  antiRepeatTriggerLimit: integer("anti_repeat_trigger_limit").notNull(),
  antiRepeatMuteMinutes: integer("anti_repeat_mute_minutes").notNull(),
  recentReplyDedupeCount: integer("recent_reply_dedupe_count").notNull(),
  voiceReplyPercent: integer("voice_reply_percent").notNull().default(20),
  updatedAt: integer("updated_at"),
});

// 群反馈条目（示例问题库）：手动收集或每日 08:00 汇总任务通过 addFeedbackEntries 写入。
// date 是反馈发生日期（YYYY-MM-DD），reportedTime 是群里提出的时间（HH:MM 或区间）。
// 管理员 解答过的问题 status 记「已解决」、solution 写清解决办法，后面有人遇到同样
// 问题按 solution 直接解答；管理员 只说明状态的记「已知状态」，不冒充已解决。
// 唯一索引按 日期+问题+提出者+时间 去重，重复写入自动跳过。
export const feedbackEntries = sqliteTable(
  "feedback_entries",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    date: text("date").notNull(),
    issue: text("issue").notNull(),
    reporter: text("reporter").notNull(),
    reportedTime: text("reported_time").notNull(),
    status: text("status", {
      enum: ["待汇总", "已知状态", "待补充", "已汇总", "已解决"],
    }).notNull(),
    solution: text("solution"),
    note: text("note"),
    source: text("source"),
    createdAt: integer("created_at").notNull(),
  },
  (table) => [
    uniqueIndex("feedback_entries_dedupe").on(
      table.date,
      table.issue,
      table.reporter,
      table.reportedTime,
    ),
  ],
);

// 示例问题库最近一次更新时间（单行，id=1）：采集完成（哪怕无新增）、
// 手动增删改、每日汇总写入都会刷新，显示在「立即采集」按钮旁边。
// 迁移时用已有条目最新的 created_at 初始化，不编造时间。
export const feedbackMeta = sqliteTable("feedback_meta", {
  id: integer("id").primaryKey(),
  lastUpdatedAt: integer("last_updated_at"),
});

// 记忆条目：记忆系统模块手动管理，或机器人/Muse通过 addMemoryEntries 写入。
// scope 分群分人不串话（主人/私聊/群/群成员/群规），target 是群名或人名；
// evidence 是原话依据；status 生效中/已淡忘/已覆盖（新事实覆盖旧的、旧的淡忘）。
// 唯一索引按 范围+对象+内容 去重；敏感信息（密码/身份证/银行卡/验证码等）
// 在 action 层拒存，不进这张表。
export const memoryEntries = sqliteTable(
  "memory_entries",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    scope: text("scope", {
      enum: ["主人", "私聊", "群", "群成员", "群规"],
    }).notNull(),
    target: text("target").notNull(),
    category: text("category", {
      enum: ["事实", "喜好", "关系", "群规", "事项", "其他"],
    }).notNull(),
    content: text("content").notNull(),
    evidence: text("evidence"),
    status: text("status", {
      enum: ["生效中", "已淡忘", "已覆盖"],
    }).notNull(),
    source: text("source"),
    createdAt: integer("created_at").notNull(),
    updatedAt: integer("updated_at").notNull(),
  },
  (table) => [
    uniqueIndex("memory_entries_dedupe").on(
      table.scope,
      table.target,
      table.content,
    ),
  ],
);

// 控制面配置（单行，id=1）：幽灵接话冷却/日上限、保底骰初始概率、
// 冷场话题开关、各群欢迎/退群开关。默认值即 示例。
// 保存后提示将同步到 relay 配置（由Muse执行同步，面板不直连机器人）。
export const controlConfig = sqliteTable("control_config", {
  id: integer("id").primaryKey(),
  ghostCooldownMinutes: integer("ghost_cooldown_minutes").notNull(),
  ghostDailyLimit: integer("ghost_daily_limit").notNull(),
  diceInitialPercent: integer("dice_initial_percent").notNull(),
  coldTopicEnabled: integer("cold_topic_enabled", { mode: "boolean" }).notNull(),
  welcome示例群: integer("welcome_tiktoh", { mode: "boolean" }).notNull(),
  welcomeTest: integer("welcome_test", { mode: "boolean" }).notNull(),
  welcomeGroupA: integer("welcome_qingqi1", { mode: "boolean" }).notNull(),
  welcomeGroupB: integer("welcome_qingqi2", { mode: "boolean" }).notNull(),
  farewell示例群: integer("farewell_tiktoh", { mode: "boolean" }).notNull(),
  farewellTest: integer("farewell_test", { mode: "boolean" }).notNull(),
  farewellGroupA: integer("farewell_qingqi1", { mode: "boolean" }).notNull(),
  farewellGroupB: integer("farewell_qingqi2", { mode: "boolean" }).notNull(),
  pluginLinkParse: integer("plugin_link_parse", { mode: "boolean" }).notNull().default(true),
  pluginToolkit: integer("plugin_toolkit", { mode: "boolean" }).notNull().default(true),
  pluginGames: integer("plugin_games", { mode: "boolean" }).notNull().default(true),
  pluginFeedback: integer("plugin_feedback", { mode: "boolean" }).notNull().default(true),
  pluginMemoryExtract: integer("plugin_memory_extract", { mode: "boolean" }).notNull().default(true),
  pluginWelcomeFarewell: integer("plugin_welcome_farewell", { mode: "boolean" }).notNull().default(true),
  pluginGhostDice: integer("plugin_ghost_dice", { mode: "boolean" }).notNull().default(true),
  // AstrBot 复刻插件（示例）：9 个默认关，
  // 用户在插件页开启并保存、同步到 relay 配置后才生效。
  pluginMemePack: integer("plugin_meme_pack", { mode: "boolean" }).notNull().default(false),
  pluginGroupDaily: integer("plugin_group_daily", { mode: "boolean" }).notNull().default(false),
  pluginRoulette: integer("plugin_roulette", { mode: "boolean" }).notNull().default(false),
  pluginSlangLearn: integer("plugin_slang_learn", { mode: "boolean" }).notNull().default(false),
  pluginMoodChat: integer("plugin_mood_chat", { mode: "boolean" }).notNull().default(false),
  pluginYejing: integer("plugin_yejing", { mode: "boolean" }).notNull().default(false),
  pluginHumanlike: integer("plugin_humanlike", { mode: "boolean" }).notNull().default(false),
  pluginElfRpg: integer("plugin_elf_rpg", { mode: "boolean" }).notNull().default(false),
  pluginVirtualWorld: integer("plugin_virtual_world", { mode: "boolean" }).notNull().default(false),
  // AstrBot 复刻插件第二批（示例）：12 个中角色自拍
  // 已开启（23:55 快照，插件共 29 个开 9 个），其余默认关，
  // 用户在插件页开启并保存、同步到 relay 配置后才生效。
  pluginSongRequest: integer("plugin_song_request", { mode: "boolean" }).notNull().default(false),
  pluginPointsCheckin: integer("plugin_points_checkin", { mode: "boolean" }).notNull().default(false),
  pluginAdRecall: integer("plugin_ad_recall", { mode: "boolean" }).notNull().default(false),
  pluginGroupImageGen: integer("plugin_group_image_gen", { mode: "boolean" }).notNull().default(false),
  pluginLotteryGuess: integer("plugin_lottery_guess", { mode: "boolean" }).notNull().default(false),
  pluginCharacterSelfie: integer("plugin_character_selfie", { mode: "boolean" }).notNull().default(true),
  pluginRssSubscribe: integer("plugin_rss_subscribe", { mode: "boolean" }).notNull().default(false),
  pluginBilibiliSubscribe: integer("plugin_bilibili_subscribe", { mode: "boolean" }).notNull().default(false),
  pluginRaiseCat: integer("plugin_raise_cat", { mode: "boolean" }).notNull().default(false),
  pluginMultiVoiceTts: integer("plugin_multi_voice_tts", { mode: "boolean" }).notNull().default(false),
  pluginNasaDaily: integer("plugin_nasa_daily", { mode: "boolean" }).notNull().default(false),
  pluginKnowledgeFaq: integer("plugin_knowledge_faq", { mode: "boolean" }).notNull().default(false),
  // 每群下次中奖概率（示例 用户要求自定义，不是起步率）：骰子快照
  // 状态里每群一个滑杆 1%–100%，保存后进入待同步；同步到机器人后该群
  // 下次掷骰按这个概率，之后没中 +10%、中了重置回起步概率，正常递增/重置。
  // 默认值即 23:55 快照的下次概率（示例群 20 / 测试 10 / 示例群A 60 / 示例群B 10），
  // 与快照一致时不算待同步。
  diceNext示例群Percent: integer("dice_next_tiktoh_percent").notNull().default(20),
  diceNextTestPercent: integer("dice_next_test_percent").notNull().default(10),
  diceNextGroupAPercent: integer("dice_next_qingqi1_percent").notNull().default(60),
  diceNextGroupBPercent: integer("dice_next_qingqi2_percent").notNull().default(10),
  // 快模型闲聊（示例「Key / 模型」模块）：只存总开关和主/备模型全名，
  // Key 值绝不落空间、不显示、无输入框——Key 只在 relay 运行时配置里。
  // 智谱示例主用 glm-4-flash 免费档；硅基流动未连接备用，5 个免费
  // 模型仍可选主/备（主备不能同款，action 层校验）。
  // 保存后进入待同步，Muse读面板跑 sync_fast_chat.py 同步到 relay
  // fast_chat.json 才生效。默认即现行：开、主 glm-4-flash、备 GLM-4-9B。
  fastChatEnabled: integer("fast_chat_enabled", { mode: "boolean" }).notNull().default(true),
  fastChatPrimaryModel: text("fast_chat_primary_model", {
    enum: [
      "glm-4-flash",
      "THUDM/GLM-4-9B-0414",
      "Qwen/Qwen2.5-7B-Instruct",
      "Qwen/Qwen3-8B",
      "Qwen/Qwen3.5-4B",
      "zai-org/GLM-5.3-Flash",
    ],
  })
    .notNull()
    .default("glm-4-flash"),
  fastChatBackupModel: text("fast_chat_backup_model", {
    enum: [
      "glm-4-flash",
      "THUDM/GLM-4-9B-0414",
      "Qwen/Qwen2.5-7B-Instruct",
      "Qwen/Qwen3-8B",
      "Qwen/Qwen3.5-4B",
      "zai-org/GLM-5.3-Flash",
    ],
  })
    .notNull()
    .default("THUDM/GLM-4-9B-0414"),
  updatedAt: integer("updated_at"),
});

// 面板自身偏好（单行，id=1）：左侧导航模块的自定义拖动排序
// （示例 用户要求「最左边的模块里面的各个模块可自定义滑动排序」）。
// nav_order 是页面 id 数组的 JSON 文本；null = 还没自定义过，用默认顺序。
// 只影响面板显示，不进 control_config、不算待同步、不用同步到机器人。
export const panelPrefs = sqliteTable("panel_prefs", {
  id: integer("id").primaryKey(),
  navOrder: text("nav_order"),
  updatedAt: integer("updated_at"),
});

// inbox 积压清理状态（单行，id=1）：「立即清理」按钮派Muse清掉机器人
// inbox 队列后经 recordInboxCleanup 写回。backlog 为清理后核对到的剩余
// 积压（null = 还没清理过，面板显示快照值；清理时核对不到也保持 null
// 不编造），clearedCount 为本次清掉条数，lastNote 是清理结果说明。
export const inboxState = sqliteTable("inbox_state", {
  id: integer("id").primaryKey(),
  backlog: integer("backlog"),
  clearedCount: integer("cleared_count"),
  lastClearedAt: integer("last_cleared_at"),
  lastNote: text("last_note"),
});
