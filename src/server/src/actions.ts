// OneBot QQ 机器人功能面板。
// 数据来自实际上线记录：示例，示例）；示例）+ OneBot 接口
// （3000/3001），Muse 当大脑。NapCat 已停用，旧 OneBot 桥已删除。
// 示例），
// 开关与滑杆存 control_config 表，保存后提示尚未同步，需同步到机器人配置。
// 实时状态为 示例），打开先显示缓存快照、后台静默刷新。
// 「Key / 模型」模块（示例）：智谱示例、主用 glm-4-flash
// 免费档；硅基流动未连接（402，免费模型也被拦）降为备用，备模型
// THUDM/GLM-4-9B-0414。Key 只在 relay 运行时配置，空间不存值、不显示、
// 无输入框。主备不能同款。
// 不包含 QQ 号、IP、密钥、密码等敏感信息。

import { defineAction, z, type ActionsModule, type Ctx } from "@hatch/space-sdk";
import { asc, desc, eq } from "drizzle-orm";
import * as schema from "./schema";

const featureSchema = z.object({
  id: z.string(),
  name: z.string(),
  category: z.enum(["聊天", "娱乐", "创作", "工具", "管理"]),
  desc: z.string(),
  trigger: z.string(),
  example: z.string(),
});

// ── 聊天约束（示例，用户已批准默认值） ──
// 数值可在面板「聊天约束调节」模块手动调节并持久保存；
// 改完后由用户告诉Muse同步到 QQ 机器人，面板本身不直接控制机器人。
const timeText = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "时间格式应为 HH:MM");

const chatConstraintsSchema = z.object({
  cooldownMinutes: z.number().int().min(0).max(60),
  dailyActiveLimit: z.number().int().min(0).max(50),
  groupReplyMaxChars: z.number().int().min(30).max(500),
  samePersonSameQuestionOnce: z.boolean(),
  nightQuietEnabled: z.boolean(),
  nightStart: timeText,
  nightEnd: timeText,
  mentionNoDelay: z.boolean(),
  linkParseNoDelay: z.boolean(),
  antiRepeatWindowMinutes: z.number().int().min(1).max(60),
  antiRepeatTriggerLimit: z.number().int().min(1).max(50),
  antiRepeatMuteMinutes: z.number().int().min(0).max(120),
  recentReplyDedupeCount: z.number().int().min(0).max(20),
  voiceReplyPercent: z.number().int().min(0).max(100),
});

type ChatConstraints = z.infer<typeof chatConstraintsSchema>;

const DEFAULT_CHAT_CONSTRAINTS: ChatConstraints = {
  cooldownMinutes: 5,
  dailyActiveLimit: 15,
  groupReplyMaxChars: 120,
  samePersonSameQuestionOnce: true,
  nightQuietEnabled: true,
  nightStart: "00:00",
  nightEnd: "07:00",
  mentionNoDelay: true,
  linkParseNoDelay: true,
  antiRepeatWindowMinutes: 5,
  antiRepeatTriggerLimit: 5,
  antiRepeatMuteMinutes: 10,
  recentReplyDedupeCount: 6,
  voiceReplyPercent: 20,
};

const chatConstraintsResponse = chatConstraintsSchema.extend({
  savedAt: z.number().nullable(),
});

async function loadChatConstraints(
  ctx: Ctx,
): Promise<z.infer<typeof chatConstraintsResponse>> {
  const db = ctx.db<typeof schema>();
  const rows = await db.select().from(schema.chatConstraints).limit(1);
  const row = rows[0];
  if (!row) return { ...DEFAULT_CHAT_CONSTRAINTS, savedAt: null };
  const { id: _id, updatedAt, ...values } = row;
  return { ...values, savedAt: updatedAt };
}

async function storeChatConstraints(
  ctx: Ctx,
  values: ChatConstraints,
): Promise<z.infer<typeof chatConstraintsResponse>> {
  const db = ctx.db<typeof schema>();
  const savedAt = Date.now();
  await db
    .insert(schema.chatConstraints)
    .values({ id: 1, ...values, updatedAt: savedAt })
    .onConflictDoUpdate({
      target: schema.chatConstraints.id,
      set: { ...values, updatedAt: savedAt },
    });
  return { ...values, savedAt };
}

function chatConstraintsRule(c: ChatConstraints) {
  const parts = [
    `主动插嘴每群冷却 ${c.cooldownMinutes} 分钟、每天每群最多主动 ${c.dailyActiveLimit} 次`,
    `群聊闲聊回复控制在约 ${c.groupReplyMaxChars} 字内（明确提问、工具包、链接解析不受限）`,
    c.samePersonSameQuestionOnce ? "同人同问题只答一次" : "同人同问题可重复回答",
    c.nightQuietEnabled
      ? `${c.nightStart}–${c.nightEnd} 不主动插嘴（@ 和明确提问照回）`
      : "夜间不设静默，照常可主动插嘴",
    c.mentionNoDelay ? "@ 不加延迟" : "@ 可加延迟",
    c.linkParseNoDelay ? "链接解析不加延迟" : "链接解析可加延迟",
    `防复读：同一关键词 ${c.antiRepeatWindowMinutes} 分钟内触发超过 ${c.antiRepeatTriggerLimit} 次就闭嘴 ${c.antiRepeatMuteMinutes} 分钟`,
    `最近 ${c.recentReplyDedupeCount} 条回复去重`,
    `语音/文字二选一：语音占 ${c.voiceReplyPercent}%、文字占 ${100 - c.voiceReplyPercent}%（每条回复只发一种，不再双发）；例外：工具包等必须发链接的只发文字，链接解析发预览卡 + 视频，不用语音回复，也不计入二选一频率，就算调到全语音也发文字`,
  ];
  return {
    title: "聊天约束",
    text: `${parts.join("；")}。数值可在「幽灵接话骰子」页的「聊天约束调节」里手动改，保存后需同步到机器人配置才生效（尚未同步），告诉Muse执行同步。`,
  };
}

// ── 群反馈条目 / 示例问题库（真实收集记录，存 feedback_entries 表） ──
// 管理员 解答过的问题记「已解决」并在 solution 写清解决办法，后面有人遇到同样
// 问题按记录直接解答；管理员 只说明状态的记「已知状态」，不冒充已解决。
// 用户在面板「手动管理记录」模块里可手动增删改全部字段（含解决办法）。
const feedbackStatus = z.enum([
  "待汇总",
  "已知状态",
  "待补充",
  "已汇总",
  "已解决",
]);

const feedbackEntryInput = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "日期格式应为 YYYY-MM-DD"),
  issue: z.string().trim().min(1).max(500),
  reporter: z.string().trim().min(1).max(100),
  reportedTime: z.string().trim().min(1).max(30),
  status: feedbackStatus,
  solution: z.string().trim().max(500).optional(),
  note: z.string().trim().max(500).optional(),
  source: z.string().trim().max(300).optional(),
});

const feedbackEntrySchema = feedbackEntryInput.extend({
  id: z.number(),
  solution: z.string().nullable(),
  note: z.string().nullable(),
  source: z.string().nullable(),
});

// 「已解决」必须带解决办法：没写清 管理员 的解法就不许标已解决，免得后面没法照着答。
function assertFeedbackSolution(entry: z.infer<typeof feedbackEntryInput>) {
  if (entry.status === "已解决" && !entry.solution?.trim()) {
    throw new Error(
      "状态选了「已解决」就要把解决办法写清（管理员 怎么解答的），后面有人遇到同样问题才能照着答。",
    );
  }
}

async function insertFeedbackEntries(
  ctx: Ctx,
  entries: z.infer<typeof feedbackEntryInput>[],
): Promise<{ added: number; skipped: number; total: number }> {
  const db = ctx.db<typeof schema>();
  const now = Date.now();
  let added = 0;
  for (const entry of entries) {
    assertFeedbackSolution(entry);
    // 管理员 后来解答了已记录的问题：同一问题（表述一致）不重复记一条，
    // 直接把原条目更新为「已解决」并写上解决办法，后面照着答。
    if (entry.status === "已解决") {
      const existing = await db
        .select()
        .from(schema.feedbackEntries)
        .where(eq(schema.feedbackEntries.issue, entry.issue))
        .limit(1);
      const row = existing[0];
      if (row) {
        if (row.status !== "已解决" || row.solution !== entry.solution) {
          await db
            .update(schema.feedbackEntries)
            .set({
              status: "已解决",
              solution: entry.solution ?? null,
              note: entry.note?.trim() ? entry.note : row.note,
            })
            .where(eq(schema.feedbackEntries.id, row.id));
          added += 1;
        }
        continue;
      }
    }
    const inserted = await db
      .insert(schema.feedbackEntries)
      .values({
        date: entry.date,
        issue: entry.issue,
        reporter: entry.reporter,
        reportedTime: entry.reportedTime,
        status: entry.status,
        solution: entry.solution?.trim() ? entry.solution : null,
        note: entry.note ?? null,
        source: entry.source ?? null,
        createdAt: now,
      })
      .onConflictDoNothing()
      .returning({ id: schema.feedbackEntries.id });
    if (inserted.length > 0) added += 1;
  }
  const all = await loadFeedbackEntries(ctx);
  if (added > 0) {
    await touchFeedbackUpdated(ctx);
    ctx.invalidateQueries({ queryKey: ["panel"] });
  }
  return { added, skipped: entries.length - added, total: all.length };
}

// 问题库最近一次更新时间：采集完成（哪怕无新增）、手动增删改、汇总写入都刷新，
// 显示在「立即采集」按钮旁边，让用户一眼知道数据有多新。
async function touchFeedbackUpdated(ctx: Ctx): Promise<void> {
  const db = ctx.db<typeof schema>();
  const now = Date.now();
  await db
    .insert(schema.feedbackMeta)
    .values({ id: 1, lastUpdatedAt: now })
    .onConflictDoUpdate({
      target: schema.feedbackMeta.id,
      set: { lastUpdatedAt: now },
    });
}

async function loadFeedbackLastUpdated(ctx: Ctx): Promise<number | null> {
  const db = ctx.db<typeof schema>();
  const rows = await db.select().from(schema.feedbackMeta).limit(1);
  const stored = rows[0]?.lastUpdatedAt ?? null;
  if (stored !== null) return stored;
  // 元数据还没写过时，用已有条目最新的创建时间兜底，不编造。
  const latest = await db
    .select({ createdAt: schema.feedbackEntries.createdAt })
    .from(schema.feedbackEntries)
    .orderBy(desc(schema.feedbackEntries.createdAt))
    .limit(1);
  return latest[0]?.createdAt ?? null;
}

async function loadFeedbackEntries(
  ctx: Ctx,
): Promise<z.infer<typeof feedbackEntrySchema>[]> {
  const db = ctx.db<typeof schema>();
  const rows = await db
    .select()
    .from(schema.feedbackEntries)
    .orderBy(
      desc(schema.feedbackEntries.date),
      asc(schema.feedbackEntries.reportedTime),
      asc(schema.feedbackEntries.id),
    )
    .limit(1000);
  return rows.map(({ createdAt: _createdAt, ...entry }) => entry);
}


// ── 记忆条目（记忆系统模块，示例） ──
// 规则借鉴 GitHub 群机器人项目（Giftia / 从绫开始 / qq-chat-robot）：
// 分群分人不串话、只记事实带原话依据、敏感信息不记、旧记忆淡忘、新事实覆盖旧的。
const memoryScope = z.enum(["主人", "私聊", "群", "群成员", "群规"]);
const memoryCategory = z.enum(["事实", "喜好", "关系", "群规", "事项", "其他"]);
const memoryStatus = z.enum(["生效中", "已淡忘", "已覆盖"]);

const memoryEntryInput = z.object({
  scope: memoryScope,
  target: z.string().trim().min(1).max(100),
  category: memoryCategory,
  content: z.string().trim().min(1).max(500),
  evidence: z.string().trim().max(500).optional(),
  status: memoryStatus,
  source: z.string().trim().max(300).optional(),
});

const memoryEntrySchema = memoryEntryInput.extend({
  id: z.number(),
  evidence: z.string().nullable(),
  source: z.string().nullable(),
  updatedAt: z.number(),
});

// 敏感信息不记：密码/身份证/银行卡/验证码等真实值拒存（只提规则本身不算）。
function assertNotSensitive(entry: z.infer<typeof memoryEntryInput>) {
  const text = `${entry.content}\n${entry.evidence ?? ""}`;
  const patterns = [
    /(密码|口令|验证码|身份证号?|银行卡号?|卡号)\s*(是|为|:|：|=)\s*\S+/,
    /\b\d{15,19}\b/,
    /\b\d{17}[\dXx]\b/,
  ];
  if (patterns.some((re) => re.test(text))) {
    throw new Error(
      "这条含敏感信息（密码/身份证/银行卡/验证码等），记忆系统不保存这类内容，删掉敏感值再记。",
    );
  }
}

async function loadMemoryEntries(
  ctx: Ctx,
): Promise<z.infer<typeof memoryEntrySchema>[]> {
  const db = ctx.db<typeof schema>();
  const rows = await db
    .select()
    .from(schema.memoryEntries)
    .orderBy(desc(schema.memoryEntries.updatedAt), desc(schema.memoryEntries.id))
    .limit(1000);
  return rows.map(({ createdAt: _createdAt, ...entry }) => entry);
}

async function insertMemoryEntries(
  ctx: Ctx,
  entries: z.infer<typeof memoryEntryInput>[],
): Promise<{ added: number; skipped: number; total: number }> {
  const db = ctx.db<typeof schema>();
  const now = Date.now();
  let added = 0;
  for (const entry of entries) {
    assertNotSensitive(entry);
    const inserted = await db
      .insert(schema.memoryEntries)
      .values({
        scope: entry.scope,
        target: entry.target,
        category: entry.category,
        content: entry.content,
        evidence: entry.evidence?.trim() ? entry.evidence : null,
        status: entry.status,
        source: entry.source ?? null,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoNothing()
      .returning({ id: schema.memoryEntries.id });
    if (inserted.length > 0) added += 1;
  }
  const all = await loadMemoryEntries(ctx);
  if (added > 0) ctx.invalidateQueries({ queryKey: ["panel"] });
  return { added, skipped: entries.length - added, total: all.length };
}

// ── 控制面配置（示例） ──
// 开关/滑杆可操作并保存到 control_config 表；保存后明确提示将同步到
// relay 配置（由Muse执行同步，面板本身不直连机器人）。默认值即
// 示例。
// 快模型闲聊可选模型（示例）：智谱 glm-4-flash 免费主用
// （示例、实测约 1.6 秒）+ 硅基流动 5 个免费模型备用（未连接，
// 连接后可用）。
const fastChatModelSchema = z.enum([
  "glm-4-flash",
  "THUDM/GLM-4-9B-0414",
  "Qwen/Qwen2.5-7B-Instruct",
  "Qwen/Qwen3-8B",
  "Qwen/Qwen3.5-4B",
  "zai-org/GLM-5.3-Flash",
]);

const controlConfigBaseSchema = z.object({
  ghostCooldownMinutes: z.number().int().min(0).max(60),
  ghostDailyLimit: z.number().int().min(0).max(50),
  diceInitialPercent: z.number().int().min(1).max(100),
  coldTopicEnabled: z.boolean(),
  welcome示例群: z.boolean(),
  welcomeTest: z.boolean(),
  welcomeGroupA: z.boolean(),
  welcomeGroupB: z.boolean(),
  farewell示例群: z.boolean(),
  farewellTest: z.boolean(),
  farewellGroupA: z.boolean(),
  farewellGroupB: z.boolean(),
  pluginLinkParse: z.boolean(),
  pluginToolkit: z.boolean(),
  pluginGames: z.boolean(),
  pluginFeedback: z.boolean(),
  pluginMemoryExtract: z.boolean(),
  pluginWelcomeFarewell: z.boolean(),
  pluginGhostDice: z.boolean(),
  pluginMemePack: z.boolean(),
  pluginGroupDaily: z.boolean(),
  pluginRoulette: z.boolean(),
  pluginSlangLearn: z.boolean(),
  pluginMoodChat: z.boolean(),
  pluginYejing: z.boolean(),
  pluginHumanlike: z.boolean(),
  pluginElfRpg: z.boolean(),
  pluginVirtualWorld: z.boolean(),
  pluginSongRequest: z.boolean(),
  pluginPointsCheckin: z.boolean(),
  pluginAdRecall: z.boolean(),
  pluginGroupImageGen: z.boolean(),
  pluginLotteryGuess: z.boolean(),
  pluginCharacterSelfie: z.boolean(),
  pluginRssSubscribe: z.boolean(),
  pluginBilibiliSubscribe: z.boolean(),
  pluginRaiseCat: z.boolean(),
  pluginMultiVoiceTts: z.boolean(),
  pluginNasaDaily: z.boolean(),
  pluginKnowledgeFaq: z.boolean(),
  // 每群下次中奖概率（不是起步率）：1%–100% 滑杆自定义，保存后待同步，
  // 同步到机器人后该群下次掷骰按这个概率，之后正常递增/重置。
  diceNext示例群Percent: z.number().int().min(1).max(100),
  diceNextTestPercent: z.number().int().min(1).max(100),
  diceNextGroupAPercent: z.number().int().min(1).max(100),
  diceNextGroupBPercent: z.number().int().min(1).max(100),
  // 快模型闲聊（Key / 模型模块）：总开关 + 主/备模型全名。只存模型名，
  // Key 值绝不进面板。保存后待同步，Muse跑 sync_fast_chat.py 同步到
  // relay fast_chat.json 才生效；关掉总开关群闲聊回 Muse 大脑（30-60 秒）。
  fastChatEnabled: z.boolean(),
  fastChatPrimaryModel: fastChatModelSchema,
  fastChatBackupModel: fastChatModelSchema,
});

// 主/备不能选同一个模型。
const controlConfigSchema = controlConfigBaseSchema.superRefine((values, ctx) => {
  if (values.fastChatPrimaryModel === values.fastChatBackupModel) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["fastChatBackupModel"],
      message: "主模型和备模型不能选同一个，换一个备模型。",
    });
  }
});

type ControlConfig = z.infer<typeof controlConfigBaseSchema>;

const DEFAULT_CONTROL_CONFIG: ControlConfig = {
  ghostCooldownMinutes: 5,
  ghostDailyLimit: 15,
  diceInitialPercent: 10,
  coldTopicEnabled: true,
  welcome示例群: true,
  welcomeTest: true,
  welcomeGroupA: true,
  welcomeGroupB: false,
  farewell示例群: true,
  farewellTest: true,
  farewellGroupA: true,
  farewellGroupB: false,
  pluginLinkParse: true,
  pluginToolkit: true,
  pluginGames: true,
  pluginFeedback: true,
  pluginMemoryExtract: true,
  pluginWelcomeFarewell: true,
  pluginGhostDice: true,
  // AstrBot 复刻插件默认全关，由用户自己在插件页开启。
  pluginMemePack: false,
  pluginGroupDaily: false,
  pluginRoulette: false,
  pluginSlangLearn: false,
  pluginMoodChat: false,
  pluginYejing: false,
  pluginHumanlike: false,
  pluginElfRpg: false,
  pluginVirtualWorld: false,
  // 第二批 12 个复刻插件同样默认全关，由用户自己开启。
  pluginSongRequest: false,
  pluginPointsCheckin: false,
  pluginAdRecall: false,
  pluginGroupImageGen: false,
  pluginLotteryGuess: false,
  pluginCharacterSelfie: true, // 角色自拍已开启（喊「来张自拍」出图）
  pluginRssSubscribe: false,
  pluginBilibiliSubscribe: false,
  pluginRaiseCat: false,
  pluginMultiVoiceTts: false,
  pluginNasaDaily: false,
  pluginKnowledgeFaq: false,
  // 每群下次中奖概率默认即 23:55 快照值，与快照一致时不算待同步。
  diceNext示例群Percent: 20,
  diceNextTestPercent: 10,
  diceNextGroupAPercent: 60,
  diceNextGroupBPercent: 10,
  // 快模型闲聊现行值：开，主智谱 glm-4-flash（免费，约 1.6 秒），
  // 备硅基 THUDM/GLM-4-9B-0414（硅基未连接，连接后可用）。
  fastChatEnabled: true,
  fastChatPrimaryModel: "glm-4-flash",
  fastChatBackupModel: "THUDM/GLM-4-9B-0414",
};

const controlConfigResponse = controlConfigBaseSchema.extend({
  savedAt: z.number().nullable(),
});

async function loadControlConfig(
  ctx: Ctx,
): Promise<z.infer<typeof controlConfigResponse>> {
  const db = ctx.db<typeof schema>();
  const rows = await db.select().from(schema.controlConfig).limit(1);
  const row = rows[0];
  if (!row) return { ...DEFAULT_CONTROL_CONFIG, savedAt: null };
  const { id: _id, updatedAt, ...values } = row;
  return { ...values, savedAt: updatedAt };
}

async function storeControlConfig(
  ctx: Ctx,
  values: ControlConfig,
): Promise<z.infer<typeof controlConfigResponse>> {
  const db = ctx.db<typeof schema>();
  const savedAt = Date.now();
  await db
    .insert(schema.controlConfig)
    .values({ id: 1, ...values, updatedAt: savedAt })
    .onConflictDoUpdate({
      target: schema.controlConfig.id,
      set: { ...values, updatedAt: savedAt },
    });
  return { ...values, savedAt };
}

// 左侧导航自定义排序（示例 用户要求各模块可拖动滑动排序）：
// 顺序存 panel_prefs 单行（页面 id 数组 JSON），只影响面板显示，
// 不进 control_config、不算待同步、不用同步到机器人。读时做归一化：
// 去掉未知/重复 id，缺的模块按默认顺序补到末尾，后续新增模块不会丢。
const NAV_PAGE_IDS = [
  "overview",
  "groups",
  "ghost",
  "welcome",
  "cold",
  "plugins",
  "keys",
  "memory",
  "feedback",
  "logs",
  "stats",
  "skills",
] as const;
const navPageIdSchema = z.enum(NAV_PAGE_IDS);
type NavPageId = z.infer<typeof navPageIdSchema>;

function normalizeNavOrder(order: readonly string[] | null | undefined): NavPageId[] {
  const seen = new Set<string>();
  const out: NavPageId[] = [];
  for (const id of order ?? []) {
    if ((NAV_PAGE_IDS as readonly string[]).includes(id) && !seen.has(id)) {
      seen.add(id);
      out.push(id as NavPageId);
    }
  }
  for (const id of NAV_PAGE_IDS) {
    if (!seen.has(id)) out.push(id);
  }
  return out;
}

async function loadNavOrder(ctx: Ctx): Promise<NavPageId[]> {
  const db = ctx.db<typeof schema>();
  const rows = await db.select().from(schema.panelPrefs).limit(1);
  const raw = rows[0]?.navOrder;
  if (!raw) return normalizeNavOrder(null);
  try {
    const parsed: unknown = JSON.parse(raw);
    return normalizeNavOrder(Array.isArray(parsed) ? parsed.map(String) : null);
  } catch {
    return normalizeNavOrder(null);
  }
}

async function storeNavOrder(
  ctx: Ctx,
  order: NavPageId[],
): Promise<{ order: NavPageId[]; savedAt: number }> {
  const db = ctx.db<typeof schema>();
  const normalized = normalizeNavOrder(order);
  const savedAt = Date.now();
  await db
    .insert(schema.panelPrefs)
    .values({ id: 1, navOrder: JSON.stringify(normalized), updatedAt: savedAt })
    .onConflictDoUpdate({
      target: schema.panelPrefs.id,
      set: { navOrder: JSON.stringify(normalized), updatedAt: savedAt },
    });
  return { order: normalized, savedAt };
}

// inbox 积压清理状态（inbox_state 单行）：「立即清理」派Muse清队列后写回，
// backlog 非空时覆盖快照积压数；核对不到剩余数就保持 null，不编造。
async function loadInboxState(ctx: Ctx) {
  const db = ctx.db<typeof schema>();
  const rows = await db.select().from(schema.inboxState).limit(1);
  const row = rows[0];
  return {
    backlog: row?.backlog ?? null,
    clearedCount: row?.clearedCount ?? null,
    lastClearedAt: row?.lastClearedAt ?? null,
    lastNote: row?.lastNote ?? null,
  };
}

// 示例）、
// 4 个群（不显示群号/QQ号/IP）、inbox 积压 0、处理中 0、保底骰快照状态
// （示例群A下次 60% 掷 5 没中、示例群B下次 10% 已中 2 次、示例群 下次 20%）、
// 插件 30 个开 10 个（原 8 个 + 角色自拍 + 快模型闲聊）、记忆 7 条、反馈 14 条（后两者为
// 数据库实时条数）。已处理条数未在本次快照中更新，仍为此前读数。
// 欢迎/退群开关与冷场开关以 control_config 保存值为准，快照只给骰子状态；
// inbox 积压以 inbox_state 的清理后核对值为准（有则覆盖快照）。
const CONTROL_SNAPSHOT = {
  snapshotAt: "示例）",
  processedMessages: 0,
  inboxBacklog: 0,
  inboxProcessing: 0,
  groups: [
    {
      id: "tiktoh",
      name: "示例反馈群",
      note: "反馈解法库所在群 · 每日 08:00 汇总",
      diceNextPercent: 20,
      diceRolls: 1,
      diceHits: 0,
      diceNote: "已掷 1 次没中，下次概率升到 20%",
    },
    {
      id: "test",
      name: "测试群",
      note: "调试验证用",
      diceNextPercent: 10,
      diceRolls: 0,
      diceHits: 0,
      diceNote: "还没掷过，下次按初始概率掷",
    },
    {
      id: "qingqi1",
      name: "示例群A",
      note: "幽灵接话已实测在转",
      diceNextPercent: 60,
      diceRolls: 5,
      diceHits: 0,
      diceNote: "已掷 5 次没中，下次概率升到 60%",
    },
    {
      id: "qingqi2",
      name: "示例群B",
      note: "欢迎关闭 · 退群通知暂停",
      diceNextPercent: 10,
      diceRolls: 0,
      diceHits: 2,
      diceNote: "已中 2 次接话，概率已重置，下次按初始 10% 掷",
    },
  ],
  ghost: {
    scoreThreshold: 1,
    quietLabel: "00:00–07:00 静默",
    diceStepPercent: 10,
    diceCapPercent: 100,
    scoring: [
      { label: "问句 / 求助", points: "+3" },
      { label: "梗词（哈哈 / 笑死 / 离谱）", points: "+2" },
      { label: "长句", points: "+1" },
      { label: "群冷场 ≥30 分钟后的消息", points: "+2" },
    ],
    qualifiedNote:
      "评分 ≥1 的消息才算合格、才掷骰子：问句、梗词、长句、冷场后的消息都算；纯表情、刷屏、凌晨静默时段不掷。不是定时掷，有合格消息就掷；没中下一条合格消息概率 +10% 继续掷，中了接话并重置回初始概率、进冷却。",
  },
  welcomeTemplate: "欢迎 @新人 进群🎉 我是 Muse",
  farewellTemplate: "QQ号退群了 江湖再见👋",
  coldTopic: {
    quietHours: 2,
    windowLabel: "07:00–23:00",
    dailyPerGroup: 1,
    note: "群里冷场超过 2 小时没人说话时，白天时段（07:00–23:00）主动抛一个话题暖场，每群每天最多 1 次，不刷屏；夜里不抛。",
  },
  // 快模型闲聊连接状态（示例）：只显示连接状态，Key 值不显示、
  // 不落空间。智谱示例主用 glm-4-flash 免费；硅基流动未连接备用。
  fastChat: {
    checkedAt: "示例",
    providers: [
      {
        id: "zhipu",
        name: "智谱",
        statusLabel: "示例 · 主用",
        connected: true,
        note: "主用 glm-4-flash 免费档，实测约 1.6 秒；Key 只在 relay 运行时配置，空间不存值、不显示。",
      },
      {
        id: "siliconflow",
        name: "硅基流动",
        statusLabel: "余额不足 · 备用",
        connected: false,
        note: "Key 还在，但未连接，现作备用；连接后下面 5 个免费模型才真正顶得上。",
      },
    ],
    models: [
      {
        id: "glm-4-flash",
        provider: "智谱",
        latencyLabel: "约 1.6 秒",
        note: "免费，现行主模型",
        selectable: true,
      },
      {
        id: "THUDM/GLM-4-9B-0414",
        provider: "硅基流动",
        latencyLabel: "约 1.8 秒",
        note: "现行备模型（硅基未连接，连接后可用）",
        selectable: true,
      },
      {
        id: "Qwen/Qwen2.5-7B-Instruct",
        provider: "硅基流动",
        latencyLabel: "约 2.8 秒",
        note: "稳定，备用可选（硅基连接后可用）",
        selectable: true,
      },
      {
        id: "Qwen/Qwen3-8B",
        provider: "硅基流动",
        latencyLabel: "约 3.4 秒",
        note: "免费可选",
        selectable: true,
      },
      {
        id: "Qwen/Qwen3.5-4B",
        provider: "硅基流动",
        latencyLabel: "约 3.7 秒",
        note: "免费可选",
        selectable: true,
      },
      {
        id: "zai-org/GLM-5.3-Flash",
        provider: "硅基流动",
        latencyLabel: "约 4.4 秒",
        note: "质量最好",
        selectable: true,
      },
    ],
  },
  linkParseSteps: [
    "有人发抖音 / B站链接，先引用回复「正在解析中，请稍等」",
    "解析出预览卡（封面 + 标题）",
    "视频直发到群里，不用点直链",
    "解析失败回退原画直链，不发文件",
  ],
  logs: [
    {
      timeLabel: "12-26",
      level: "模型",
      group: "全局",
      text: "快模型切换：智谱示例，主用 glm-4-flash 免费档（实测约 1.6 秒）；硅基流动未连接被拦（402，免费模型也拦），降为备用，备模型 THUDM/GLM-4-9B-0414，连接后可用。Key 只在 relay 运行时配置，不进空间。",
    },
    {
      timeLabel: "12-26",
      level: "模型",
      group: "全局",
      text: "快模型闲聊上线初期：硅基流动主用 THUDM/GLM-4-9B-0414（约 1.8 秒），备 Qwen/Qwen2.5-7B-Instruct（约 2.8 秒），智谱当时还没接入；之后硅基未连接、智谱 glm-4-flash 接入主用，见上一条。主备在「Key / 模型」页可换，保存后同步到 relay fast_chat.json 生效。",
    },
    {
      timeLabel: "12-25 晚间",
      level: "骰子",
      group: "示例群A",
      text: "保底骰连掷 5 次没中，下次概率升到 60%，继续潜水等合格消息。",
    },
    {
      timeLabel: "12-25 晚间",
      level: "骰子",
      group: "示例群B",
      text: "保底骰已中 2 次接话，概率重置回初始 10%。",
    },
    {
      timeLabel: "12-25 晚间",
      level: "骰子",
      group: "示例反馈群",
      text: "合格消息触发掷骰：10% 没中，继续潜水，下次概率升到 20%。",
    },
    {
      timeLabel: "12-25 晚间",
      level: "欢迎",
      group: "示例群B",
      text: "该群欢迎开关关闭，新人进群不发欢迎（跳过）。",
    },
    {
      timeLabel: "12-25 晚间",
      level: "退群",
      group: "示例群B",
      text: "该群退群通知已暂停，有人退群不发送别（跳过）。",
    },
    {
      timeLabel: "12-25 23:55",
      level: "系统",
      group: "全局",
      text: "状态快照：QQ 在线（SnowLuma 桥，QQ 3.2.35 锁定），4 个群，inbox 积压 0 条、处理中 0 条，插件 30 个开 10 个（原 8 个 + 角色自拍 + 快模型闲聊），记忆 7 条、反馈 14 条，回复文字 80% / 语音 20%。",
    },
    {
      timeLabel: "12-25 晚间",
      level: "系统",
      group: "全局",
      text: "保底骰接话已上线：初始 10%、没中 +10%、封顶 100%、中了重置；冷却 5 分钟/群，每天每群最多 15 次，评分 ≥1 才掷，00:00–07:00 静默。",
    },
    {
      timeLabel: "12-25 晚间",
      level: "系统",
      group: "全局",
      text: "冷场抛话题开启：冷场超过 2 小时、07:00–23:00、每群每天最多 1 次。",
    },
    {
      timeLabel: "12-25 晚间",
      level: "解析",
      group: "全局",
      text: "链接解析规则：引用「正在解析中」→ 预览卡 → 视频直发 → 失败回退原画直链，不发文件。",
    },
  ],
};


const PANEL = {
  botName: "OneBot",
  status: "online" as const,
  statusLabel: "在线",
  updatedAt: "示例，现役栈：Linux QQ 3.2.35 + SnowLuma 桥 + OneBot 接口，Muse 当大脑；示例，旧 OneBot 桥已删除，NapCat 已停用。私聊全回；群里 @ 它、提问或光甩链接都能触发，对你在群里的话尽量少接、偶尔接一两次。普通回复语音/文字二选一（现行文字 80% / 语音 20%，在「幽灵接话骰子」页的聊天约束里可调；工具包等发链接的只发文字，链接解析发预览卡 + 视频）。面板已升级为 AstrBot 风格控制面：左侧导航切换概览 / 群管理 / 幽灵接话骰子 / 欢迎退群开关 / 冷场话题 / 插件 / Key·模型 / 记忆 / 反馈 / 日志 / 统计 / 技能，开关和滑杆可操作保存，保存后需同步到机器人配置才生效（尚未同步）。群闲聊走快模型（智谱示例主用 glm-4-flash 免费档约 1.6 秒，硅基流动未连接备用、备 THUDM/GLM-4-9B-0414，难题仍回 Muse 大脑；在「Key / 模型」页可开关和换主备，Key 不显示不落空间）。示例快照：机器人在线，inbox 积压 0、处理中 0，4 个群，插件 30 个开 10 个（原 8 个 + 角色自拍 + 快模型闲聊，其余关闭），记忆 7 条、反馈 14 条。",
  dutyStatus: "待机守群中",
  senses: [
    { emoji: "", sense: "看", ability: "看图识图答疑、抖音和 B站链接解析出预览卡 + 视频直发，不用点直链（有人发解析链接先回一句「正在解析中，请稍等」；解析失败回退原链接，不发文件）", how: "私聊或群里发图、甩链接" },
    { emoji: "", sense: "听", ability: "听懂语音消息并接话，点歌报歌名就能点", how: "发语音条 / 说「点歌 + 歌名」" },
    { emoji: "", sense: "说", ability: "每条普通回复语音/文字二选一（现行文字 80% / 语音 20%，频率可在「幽灵接话骰子」页手动调节；工具包等必须发链接的只发文字、不用语音，链接解析发预览卡 + 视频），还能语音唱歌", how: "按设定频率自动选 / 说「唱一首 + 歌名」" },
    { emoji: "", sense: "表情", ability: "真 QQ 表情、水群接梗、梗百科、今日心情、戳一戳、表情包生成", how: "聊天自动带表情 / 说「做个表情包」" },
    { emoji: "", sense: "记", ability: "记忆已开启记事，单独成模块：分群分人不串话、只记事实带原话依据、敏感信息不记、旧记忆淡忘、新事实覆盖旧的；只回 5 分钟内的消息，超 5 分钟自动过期不回", how: "点左侧导航「记忆」进入模块 / 说「记住……」" },
    { emoji: "", sense: "心境", ability: "心境语气：按当下心情和气氛调整回复语气，不机械复读", how: "自动，聊天时体现" },
    { emoji: "", sense: "群聊", ability: "进群守群：@ / 提问 / 光甩链接都能唤醒，刷屏自动过滤；对你在群里的发言尽量少接话，偶尔接一两次", how: "群里 @OneBot" },
    { emoji: "", sense: "主动", ability: "私聊全回、掉线自动守护拉回；冷场抛话题已开启（群里冷场 2 小时、白天时段抛话题暖场，每群每天最多 1 次）；幽灵接话保底骰：评分 ≥1 的合格消息才掷，起步概率滑杆自定义、没中 +10%、封顶 100%、中了接话并重置，冷却 5 分钟/群、每天每群最多 15 次、00:00–07:00 静默；每晚 23:30 催睡觉、每天 07:00 叫起床（QQ 私聊文字 + 语音）；暂时只收集 示例反馈群一个群的反馈，24 小时收集，每天 08:00 汇总推送，同样问题自己优化合并表述、只记录一次，不重复记录/回复/推送，管理员 解答过的问题记「已解决」并写清解决办法，后面有人遇到同样问题按记录直接在群里解答告知，没记录/不确定不编解法；管理员 只说明状态的记「已知状态」，不冒充已解决；每收集一条新反馈，都在群里回复已记录", how: "自动，不用催" },
    { emoji: "", sense: "运维", ability: "你的服务器 ECS + SnowLuma 桥 + OneBot 接口部署；在线状态检查（get_status 判活）、自动登录续期、好友 / 群 / 成员查看、禁言撤回", how: "对 Muse 下管理指令" },
  ],
  account: {
    nickname: "OneBot",
    statusLabel: "在线",
    autoLoginLabel: "已开启",
    deploymentLabel: "你的服务器 ECS 2核2G · SnowLuma 桥 + OneBot",
    friendCountLabel: "面板未记录，以 QQ 内好友列表为准",
    groupCountLabel: "4 个群（示例反馈群、测试群、示例群A、示例群B）",
    rescanExample: "OneBot 掉线了，帮我重新扫码登录",
    rescanSteps: [
      "先确认 OneBot 是真掉线：私聊发一条消息，没回应再往下走。",
      "对 Muse 说「OneBot 掉线了，帮我重新扫码登录」，Muse 会在服务器上打开登录二维码。",
      "用手机 QQ 扫码并确认登录，记得勾上自动登录。",
      "登录后私聊发一条「测试」，收到文字或语音回复就说明恢复了。",
    ],
    riskNote:
      "这是个人 QQ 号在你的服务器服务器上登录，QQ 仍可能弹出异地登录提醒，严重时有临时冻结风险。别频繁上下线、别短时间群发大量消息；收到安全提醒先在手机 QQ 里确认是本人操作。",
  },
  schedules: [
    {
      name: "催睡觉",
      time: "每晚 23:30",
      text: "QQ 私聊文字 + 语音双发：嘴上嫌弃你「又熬夜！」，心里舍不得、想多陪一会儿，一两句话催你早点睡。",
    },
    {
      name: "叫起床",
      time: "每天 07:00",
      text: "QQ 私聊文字 + 语音双发：元气满满的早安，嫌弃你赖床，催你别磨蹭。",
    },
    {
      name: "群反馈每日汇总",
      time: "每天 08:00",
      text: "暂时只收集 示例反馈群一个群的反馈，其他群先不收集。24 小时收集，每天早上 8 点汇总推送到手机；同样的问题自己优化合并表述、只记录一次，跨天去重、不重复记录、不重复推送，无新增只推一句无新增。管理员 解答过的问题记「已解决」并写清解决办法，后面有人遇到同样问题按记录直接在群里解答告知，没记录/不确定不编解法；管理员 只说明状态的记「已知状态」，不冒充已解决。以后每收集一条新反馈，都在群里回复已记录，重复反馈不重复回复。",
    },
  ],
  // ── 群反馈每日汇总：单独的分类内容模块（示例） ──
  // 规则内容按分类组织；收集到的真实反馈条目存在 feedback_entries 表，
  // 由 addFeedbackEntries 写入（手动收集 / 每日 08:00 汇总任务），模块里按日期查看。
  groupFeedback: {
    title: "群反馈每日汇总",
    statusLabel: "已启用",
    pushTimeLabel: "每天 08:00",
    groupLabel: "暂时只收 示例反馈群",
    summary:
      "暂时只收集 示例反馈群一个群的反馈，其他群先不收集。每天早上 08:00 把过去 24 小时的反馈汇总推送到手机；等不及也可以点「已收集反馈」右边的「立即采集」，Muse马上进群看最近有没有新问题反馈。同样的问题自己优化合并表述、只记录一次，跨天去重、不重复记录、不重复推送，无新增只推一句无新增。管理员 解答过的问题记「已解决」并写清解决办法，后面有人遇到同样问题按记录直接在群里解答告知，没记录/不确定不编解法；管理员 只说明状态的记「已知状态」，不冒充已解决。以后每收集一条新反馈，都在群里回复已记录，重复反馈不重复回复。",
    collectAnswer: {
      question: "多久收集一次？",
      answer:
        "每天早上 08:00 自动收集一次，一次把过去 24 小时（昨天 08:00 到今天 08:00）示例反馈群里的反馈全拉出来汇总。等不及就点「已收集反馈」右边的「立即采集」，Muse马上进群看最近的新反馈，记下的新条目会自动出现在这里。平时不隔几分钟巡查收集；群里有人遇到 管理员 解答过的问题时，机器人按问题库里记录的解决办法当时直接解答。同样的问题只优化合并表述、记录一次，不重复记录、不重复回复已记录；管理员 后来解答了已记录的问题，就把原条目更新为「已解决」并补上解决办法。",
    },
    categories: [
      {
        id: "rhythm",
        name: "收集节奏",
        desc: "多久收集一次、覆盖哪段时间、什么时候推",
        items: [
          {
            title: "每天 08:00 收集一次",
            text: "每天早上 8 点收集一次，不是一天里隔几分钟巡查一遍。",
          },
          {
            title: "一次覆盖过去 24 小时",
            text: "每次汇总的是昨天 08:00 到今天 08:00 这一整天里群里出现的反馈。",
          },
          {
            title: "收集完就推送",
            text: "08:00 汇总完成后推送到手机，早上打开手机就能看昨天的反馈。",
          },
          {
            title: "平时不巡查收集",
            text: "两次汇总之间不定时抓取；例外是群里有人遇到 管理员 解答过的问题时，机器人按记录的解决办法当时直接解答（见「已解决与解法」分类）。",
          },
          {
            title: "等不及就点「立即采集」",
            text: "点「已收集反馈」右边的「立即采集」，Muse马上进 示例反馈群看最近有没有新问题反馈：新问题优化合并表述、只记录一次，记下后自动出现在这里，群里也会回复已记录；采集时也会看 管理员 有没有解答过新旧问题，解答过的记「已解决」并写清解决办法；没有新问题就不会新增条目。采集要等一会儿，按钮会显示「采集中…」，完成后这里自动刷新。",
          },
        ],
      },
      {
        id: "scope",
        name: "收集范围",
        desc: "收哪个群、收什么内容",
        items: [
          {
            title: "只收 示例反馈群",
            text: "暂时只收集 示例反馈群一个群的反馈，其他群先不收集。",
          },
          {
            title: "收群里反馈的问题",
            text: "群成员在群里反馈的使用问题会被纳入每日汇总，方便集中看、集中处理；管理员 在群里的解答也一起收集，记进对应问题的解决办法。",
          },
          {
            title: "扩到其他群要你点头",
            text: "以后想把其他群也纳入收集，告诉Muse加上就行；没说之前只收这一个群。",
          },
        ],
      },
      {
        id: "dedupe",
        name: "去重与推送",
        desc: "同样的问题怎么处理、没新反馈时推什么",
        items: [
          {
            title: "同样问题只记录一次",
            text: "如果有人反馈同样的问题，机器人自己优化合并表述，只记录一次就行：不重复记录、不重复回复已记录，跨天出现也只推一次，汇总前先和之前推过的内容比对去重。",
          },
          {
            title: "无新增只推一句",
            text: "过去 24 小时没有新反馈时，只推一句无新增，不发空汇总刷屏。",
          },
          {
            title: "推送到手机",
            text: "汇总每天 08:00 推送到手机，不用进群翻聊天记录找反馈。",
          },
        ],
      },
      {
        id: "answer",
        name: "已解决与解法",
        desc: "管理员 解答过的问题记已解决+解决办法，后面照着答",
        items: [
          {
            title: "管理员 解答过就记「已解决」",
            text: "收集问题时连 管理员 的解答一起看：管理员 给了明确解决办法的，条目状态记「已解决」，并在「解决办法」里写清 管理员 怎么解答的（谁确认恢复了也写上）。管理员 后来才解答已记录的问题，就把原条目更新为已解决、补上解决办法，不重复记一条。",
          },
          {
            title: "只说明状态不冒充已解决",
            text: "管理员 只是说明情况（比如分享功能暂时被砍、关注/历史确认存在）、没给解决办法的，记「已知状态」或保持待汇总，不标已解决。",
          },
          {
            title: "后面遇到同样问题直接解答",
            text: "群里有人遇到 管理员 解答过的问题，机器人按问题库里记录的解决办法当时直接解答告知，不用等 @、不用等第二天汇总。没记录、没把握的解法不编，照常收集记录等 管理员 解答。",
            example: "这个问题 管理员 解答过✅ <解决办法>，你按这个试试",
          },
          {
            title: "解答不等于重复推送",
            text: "群里解答归解答；同样的问题只优化合并表述、记录一次，每日汇总里也只出现一次，不重复记录、不重复回复已记录、不重复推。",
          },
        ],
      },
      {
        id: "recorded",
        name: "记录回复",
        desc: "每收集一条新反馈就在群里回复已记录，管理员 解答过的带解决办法",
        items: [
          {
            title: "每收集一条新反馈回复一次",
            text: "以后每收集到一条新的反馈，就在 示例反馈群里回复一次已经记录，让提出者知道这条收到了、记下了，不用猜有没有被收集。如果有人反馈同样的问题，机器人自己优化合并表述、只记录一次就行，不再重复记录，也不再重复回复已记录；但 管理员 已解答过的问题例外——直接按记录的解决办法解答告知。",
          },
          {
            title: "普通反馈回复模板",
            text: "回复带上这条反馈的内容要点，说明已记录进群反馈汇总。",
            example: "收到✅ 这条已记录进群反馈汇总：<问题要点>",
          },
          {
            title: "管理员 已解答的回复模板",
            text: "管理员 解答过的问题，回复时带上解决办法并标明已解决，后面有人再问就照这个答。",
            example: "收到✅ 这条已记录，管理员 已解答：<解决办法>，记为已解决",
          },
        ],
      },
      {
        id: "howto",
        name: "怎么问",
        desc: "想临时查反馈时这样问",
        items: [
          {
            title: "问最近的反馈",
            text: "不用等早上 08:00，直接问 Muse 或在群里问 OneBot 都行。",
            example: "示例群里最近有什么反馈",
          },
          {
            title: "问收集节奏",
            text: "收集时间、范围、去重规则随时能问，答案和这个模块里写的一致。",
            example: "群反馈汇总多久收集一次",
          },
          {
            title: "问已解决的问题和解法",
            text: "问题库里标「已解决」的条目都带解决办法，问一句就能查 管理员 当时怎么解答的。",
            example: "示例群 哪些问题 管理员 解答过了，解决办法是什么",
          },
        ],
      },
    ],
  },

  // ── 记忆系统：单独的分类内容模块（示例） ──
  // 规则借鉴 GitHub 群机器人项目：Giftia（每群上下文隔离、长期记忆后台提炼、
  // 原子事实带原话依据、群规按群隔离）、从绫开始（分级会淡忘的长期记忆、
  // 人物关系、消息防抖）、qq-chat-robot（明确说「记住」才存长期记忆，
  // 密码/身份证/银行卡拒绝保存）。硬规定：只回 5 分钟内的消息，其余按记忆系统自主处理。
  // 已记录的记忆条目存在 memory_entries 表，可在模块里手动增删改。
  memoryModule: {
    title: "记忆系统",
    statusLabel: "已启用",
    scopeLabel: "分群分人不串话",
    summary:
      "记忆已开启记事，单独成模块：每个群、每个人、私聊各记各的，不串话；只记事实并带原话依据，不把猜测当记忆；密码、身份证、银行卡、验证码等敏感信息一律不记；旧记忆会淡忘，新事实覆盖旧的。硬规定：只回 5 分钟内的消息，超 5 分钟自动过期不回、不积压，其余按记忆系统自主处理。已记录的记忆可在本模块里查看、搜索、手动增删改，保存后需同步到机器人配置才生效（尚未同步），告诉Muse执行同步。",
    hardRule: {
      question: "回复时效硬规定",
      answer:
        "只回 5 分钟内的消息：超过 5 分钟还没处理的消息自动过期清掉，不回、不积压，免得回陈年旧消息。5 分钟内该不该回、怎么回，其余都按记忆系统自主处理：结合这个群/这个人的记忆、群规和当下上下文判断。",
    },
    sources: [
      {
        name: "Giftia（astrbot_plugin_giftia）",
        note: "每群上下文隔离、长期记忆后台提炼、原子事实带原话依据、群规按群隔离",
        url: "https://github.com/Giftia-Lab/astrbot_plugin_giftia",
      },
      {
        name: "从绫开始（astrbot_plugin_congling）",
        note: "分级会淡忘的长期记忆、人物关系、消息防抖",
        url: "https://github.com/LUOSHUI319/astrbot_plugin_congling",
      },
      {
        name: "qq-chat-robot（记忆规则参考）",
        note: "明确说「记住」才存长期记忆；密码/身份证/银行卡拒绝保存",
        url: "",
      },
    ],
    categories: [
      {
        id: "isolation",
        name: "分群分人",
        desc: "每个群、每个人、私聊各记各的，不串话",
        items: [
          {
            title: "每群上下文隔离",
            text: "每个群的聊天上下文和记忆单独存放，这个群聊过的事不带到另一个群里说。",
          },
          {
            title: "分人记",
            text: "群里谁在说话分得清：每个群成员的事实、喜好、关系单独记，对不同的人用对应的称呼和语气。",
          },
          {
            title: "私聊和群聊不串",
            text: "私聊里说的事不拿到群里讲，群里的事也不当成私聊记忆；主人记忆单独一份，最高优先级。",
          },
          {
            title: "群规按群隔离",
            text: "每个群的群规单独记、单独生效，A 群的规矩不套到 B 群头上。",
          },
        ],
      },
      {
        id: "facts",
        name: "只记事实",
        desc: "原子事实 + 原话依据，不记猜测",
        items: [
          {
            title: "只记事实，带原话依据",
            text: "长期记忆只存能核对的事实，每条尽量带上原话依据；没说过、没依据的不编、不猜。",
          },
          {
            title: "后台提炼，不打断聊天",
            text: "聊天中不逐句存档，后台把值得记的提炼成一条条原子事实（谁、什么事），下次聊到能准确调出来。",
          },
          {
            title: "说「记住」必记",
            text: "明确说「记住……」的直接存进长期记忆；随口闲聊只进短期上下文，不全都变长期记忆。",
            example: "记住，我不喝奶茶",
          },
          {
            title: "人物关系也记",
            text: "谁和谁什么关系、谁是群主/管理员这类关系事实单独记，认人不靠猜。",
          },
        ],
      },
      {
        id: "sensitive",
        name: "敏感不记",
        desc: "密码、身份证、银行卡、验证码一律拒存",
        items: [
          {
            title: "敏感信息拒绝保存",
            text: "密码、身份证号、银行卡号、验证码这类信息，哪怕明确说「记住」也不存进记忆，面板手动添加也会被拦下。",
          },
          {
            title: "不记不等于不提醒",
            text: "群里有人发敏感信息，机器人可以提醒别在群里发，但不会把内容记下来以后复述。",
          },
        ],
      },
      {
        id: "forgetting",
        name: "淡忘与更新",
        desc: "旧记忆淡忘，新事实覆盖旧的",
        items: [
          {
            title: "分级淡忘",
            text: "记忆分级：重要的长期留，琐碎的随时间淡忘，越久没被提到的越先淡掉，不让旧事一直占地方。",
          },
          {
            title: "新事实覆盖旧的",
            text: "同一件事有了新说法，以最新的为准，旧条目标记为「已覆盖」，不再按旧的回答。",
            example: "我搬家了，以后不在老地方了",
          },
          {
            title: "说忘就忘",
            text: "明确说「忘掉……」就把对应记忆标记淡忘/删掉，不再提起。",
            example: "忘掉我刚才说的那件事",
          },
        ],
      },
      {
        id: "timeliness",
        name: "回复时效",
        desc: "硬规定：只回 5 分钟内的消息",
        items: [
          {
            title: "只回 5 分钟内的消息",
            text: "硬规定：回复只针对 5 分钟内的上下文内容。超过 5 分钟还没处理的消息自动过期清掉，不回、不积压。",
          },
          {
            title: "其余按记忆系统自主处理",
            text: "5 分钟内该不该回、回什么，结合这个群/这个人的记忆、群规、聊天约束自主判断，不用逐条请示。",
          },
          {
            title: "防抖合并",
            text: "同一个人连发多条先合并看完再回，不一条一条抢答，也减少积压。",
          },
        ],
      },
      {
        id: "howto",
        name: "怎么用",
        desc: "让它记、问它记了什么、让它忘",
        items: [
          {
            title: "让它记住",
            text: "私聊或群里 @ 它说「记住……」，会按当前群/人存进对应记忆。",
            example: "@OneBot 记住，这个群周五晚上开黑",
          },
          {
            title: "问它记了什么",
            text: "直接问它还记不记得某件事，或在本模块「已记录记忆」里搜索查看。",
            example: "你还记得我上次说的吗",
          },
          {
            title: "手动管理",
            text: "本模块上方可以手动新增、编辑、删除记忆条目（选范围、对象、分类，填内容和原话依据）；保存后需同步到机器人配置才生效（尚未同步），告诉Muse执行同步。",
          },
        ],
      },
    ],
  },
  deployment: [
    { label: "部署位置", value: "你的服务器" },
    { label: "服务器", value: "ECS 2核2G" },
    { label: "迁移记录", value: "示例；同日 16:32 切换 SnowLuma 桥，视频直发实测通过" },
    { label: "现役桥", value: "SnowLuma v2.4.2（Linux 发行包，Docker 镜像已下架）" },
    { label: "QQ 版本", value: "Linux QQ 3.2.35-54395（已锁定版本，防自动升级断桥）" },
    { label: "OneBot 接口", value: "3000 / 3001 端口" },
    { label: "旧桥状态", value: "OneBot 已删除（源码/备份/日志全清）；NapCat 已停用" },
    { label: "免费试用", value: "示例" },
    { label: "到期提醒", value: "示例" },
    { label: "机器人", value: "OneBot" },
    { label: "自动登录", value: "已开启" },
    { label: "协议", value: "OneBot" },
    { label: "智能接线", value: "Muse" },
  ],
  serverTrial: {
    providerLabel: "你的服务器 ECS",
    planLabel: "示例服务器",
    startedAt: "示例；示例",
  },
  rules: [
    {
      title: "幽灵接话保底骰（潜水冒泡）",
      text: "不要太活跃，偶尔抽空去群里接一句就行：合格消息先评分、评分 ≥1 才掷保底骰（问句/求助 +3，梗词哈哈/笑死/离谱 +2，长句 +1，群冷场 ≥30 分钟 +2；纯表情、刷屏不算合格）。骰子每群独立：起步概率滑杆自定义（以面板保存值为准），没中下一次 +10%，封顶 100% 必中，中了就接话并重置回起步概率；不是定时掷，有合格消息就掷。冷却 5 分钟/群、每天每群最多 15 次，00:00–07:00 静默不掷。@、提问、链接、工具包照常处理；欢迎/退群按各群开关（示例群B欢迎关、退群暂停）。冷却、日上限可在「幽灵接话骰子」页调节，骰子起步概率在该页用滑杆自定义（1%–100%），保存后同步到机器人配置才生效。",
    },
    {
      title: "冷场抛话题（已开启）",
      text: "冷场抛话题已开启，四个群都覆盖：群里冷场超过 2 小时没人说话时，07:00–23:00 白天时段主动抛一个话题暖场，每群每天最多 1 次，不刷屏；夜里不抛，不吵群。开关在「冷场话题」页可调。",
    },
    {
      title: "群聊尽量少接你的话",
      text: "不是不接你的话，是尽量少接：你在群聊里发言时 OneBot 偶尔接一两次就行，不句句都接、免得吵；你明确 @ 它、提问或甩链接时照常处理。私聊照常全回，群里其他人照旧按 @ / 提问 / 链接等规则处理。",
    },
    {
      title: "语音 / 文字二选一",
      text: "每条普通回复只发语音或文字一种，不再双发；现行文字 80% / 语音 20%，比例在「幽灵接话骰子」页的「聊天约束调节」里手动拖动调节，保存后需同步到机器人配置才生效（尚未同步），告诉Muse执行同步。例外：工具包等必须发链接的，还是发文字，不用语音回复；链接解析发预览卡 + 视频直发，也不计入二选一频率，就算调到全语音也发文字。",
    },
    {
      title: "工具包关键词",
      text: "任何群、你以外任何人发「工具包」，先识别群里近期消息：若别的机器人已经回复了工具包链接，就不再重复回复；没人回复时才原样发示例订阅链接（只发文字链接，不发语音）。你在群里发「工具包」也尽量少接，没人回复时才补发。",
    },
    {
      title: "欢迎开关与模板（示例群B群已关闭）",
      text: "欢迎按群开关：示例群B欢迎已关闭，该群新人进群不发欢迎；示例反馈群、测试群、示例群A照常，新人进群只发一句短的：「欢迎 @新人 进群🎉 我是 Muse」，一句话完事，不带功能介绍。各群开关在「欢迎退群开关」页可调。",
    },
    {
      title: "退群开关与送别（示例群B群已暂停）",
      text: "退群通知按群开关：示例群B已暂停，该群有人退群不发送别；其他群照常，有人退群时发「QQ号退群了 江湖再见👋」，用 QQ 号不用昵称，简短一句完事。各群开关在「欢迎退群开关」页可调。",
    },
    {
      title: "链接解析走快车道",
      text: "链接解析自动快车道处理，带封面卡片，不弹审核；预览卡 + 视频直发，不用点直链，不用语音回复。",
    },
    {
      title: "解析先回「正在解析中」",
      text: "有人发抖音 / B站解析链接时，先立刻回复一句「正在解析中，请稍等」，再走快车道解析出预览卡 + 视频直发；解析失败回退原链接，不发文件，不用再多解释。",
    },
    {
      title: "进群 / 退群检测",
      text: "入群、退群走事件驱动秒识别：桥实时推送进群/退群事件，1–3 秒内发欢迎或送别（QQ 服务器推送本身要几百毫秒到一两秒，毫秒级做不到）；成员名单轮询留着兜底防漏。例外：示例群B群欢迎已关闭、退群通知已暂停，该群新人进群不发欢迎、有人退群不发送别，其他群照常。",
    },
    {
      title: "定时催睡叫醒",
      text: "催睡觉每晚 23:30，叫起床每天 07:00。",
    },
    {
      title: "群反馈每日汇总",
      text: "暂时只收集 示例反馈群一个群的反馈，其他群先不收集。24 小时收集，每天早上 08:00 汇总推送；如果有人反馈同样的问题，机器人自己优化合并表述、只记录一次就行，不重复记录、不重复推送，无新增只推一句无新增。管理员 解答过的问题记「已解决」并写清解决办法，后面有人遇到同样问题按记录直接在群里解答告知，没记录/不确定不编解法；管理员 只说明状态的记「已知状态」，不冒充已解决。以后每收集一条新反馈，都在群里回复已记录，重复反馈不重复回复。",
    },
    {
      title: "大肥鱼功能全开",
      text: "看图、听语音、真 QQ 表情、长期记忆、认人、心境语气、戳一戳、表情包生成。",
    },
    {
      title: "记忆系统单独成模块",
      text: "记忆已开启记事。借鉴 GitHub 群机器人项目（Giftia / 从绫开始 / qq-chat-robot）：记忆分群分人不串话（每群、私聊、每个群成员、群规各记各的），只记事实并带原话依据，敏感信息（密码/身份证/银行卡/验证码）一律不记，旧记忆淡忘、新事实覆盖旧的。点左侧导航「记忆」可查看规则和已记录记忆、手动增删改，保存后需同步到机器人配置才生效（尚未同步），告诉Muse执行同步。",
    },
    {
      title: "只回 5 分钟内的消息",
      text: "硬规定：只回 5 分钟内上下文的内容，超过 5 分钟还没处理的消息自动过期清掉，不回、不积压；其余按记忆系统自主处理。",
    },
    {
      title: "控制面导航",
      text: "面板是 AstrBot WebUI 风格控制面：左侧导航切换概览 / 群管理 / 幽灵接话骰子 / 欢迎退群开关 / 冷场话题 / 插件 / 记忆 / 反馈 / 日志 / 统计 / 技能。开关和滑杆（各群欢迎/退群、冷场话题、幽灵冷却、日上限、骰子起步概率）可操作保存，保存后需同步到机器人配置才生效（尚未同步）；打开先显示缓存快照、后台静默刷新，不空白转圈。",
    },
  ],
  triggers: [
    {
      title: "私聊直接发",
      desc: "私聊 OneBot 发任何消息都会回，不用加前缀，按语音/文字二选一频率回复。",
      example: "在吗，帮我看看这个",
    },
    {
      title: "群里 @ 它",
      desc: "群聊里 @OneBot 再说话，或直接向它提问，就会接话处理。你本人在群里发言它尽量少接，偶尔接一两次；明确 @ 它或提问照常回。",
      example: "@OneBot 画个圣诞树",
    },
    {
      title: "群里光甩链接",
      desc: "抖音和 B站链接都不用 @，直接发到群里就先回一句「正在解析中，请稍等」，再自动解析出预览卡 + 视频直发，不用点直链；失败回退原链接，不发文件。",
      example: "（直接粘贴抖音或 B站分享链接）",
    },
    {
      title: "水群接梗",
      desc: "群里闲聊抛梗它能接，普通刷屏消息会自动过滤，不抢话。",
      example: "这波啊，这波是……",
    },
    {
      title: "对 Muse 下管理指令",
      desc: "查好友 / 群列表、处理申请、禁言、撤回这类操作，直接对 Muse 说就行。",
      example: "看看 OneBot 现在在哪些群里",
    },
  ],
  features: [
    {
      id: "chat",
      name: "聊天答疑",
      category: "聊天" as const,
      desc: "日常聊天、问题解答、解释概念，私聊和群里 @ 都能问。",
      trigger: "私聊直接问 / 群里 @ 提问",
      example: "帮我解释一下什么是 ECS",
    },
    {
      id: "private-reply",
      name: "私聊全回",
      category: "聊天" as const,
      desc: "私聊消息条条有回应，不用等巡查，消息一到就处理。",
      trigger: "私聊发消息",
      example: "测试",
    },
    {
      id: "group-banter",
      name: "水群接梗",
      category: "聊天" as const,
      desc: "群里闲聊抛梗能接住：消息评分 ≥1 算合格（问句/求助 +3、梗词 +2、长句 +1、冷场 ≥30 分钟 +2），合格消息掷保底骰决定接不接话（起步概率滑杆自定义、没中 +10%、封顶 100%、中了重置），冷却 5 分钟/群、每天每群最多 15 次、00:00–07:00 静默；普通刷屏自动过滤，不抢话、不刷屏。群里冷场超过 2 小时、07:00–23:00 还会抛话题暖场，每群每天最多 1 次。",
      trigger: "群里抛梗闲聊",
      example: "这波啊，这波是……",
    },
    {
      id: "group-qa",
      name: "群提问解答",
      category: "聊天" as const,
      desc: "群里 @ 它或直接向它提问，问题当场解答，群友都能看到。",
      trigger: "群里 @ / 提问",
      example: "@OneBot 你怎么看",
    },
    {
      id: "text-voice",
      name: "语音 / 文字二选一",
      category: "聊天" as const,
      desc: "每条普通回复只发语音或文字一种，不再双发；现行文字 80% / 语音 20%，比例在「幽灵接话骰子」页的「聊天约束调节」里手动调节。例外：工具包等必须发链接的只发文字、不用语音，链接解析发预览卡 + 视频。",
      trigger: "自动，按设定频率二选一（发链接的只发文字）",
      example: "讲个笑话听听",
    },
    {
      id: "link-parse",
      name: "抖音 / B站链接解析",
      category: "工具" as const,
      desc: "有人发抖音、B站分享链接时先回一句「正在解析中，请稍等」，再自动解析，返回预览卡片 + 视频直发，不用点直链；解析失败回退原链接，不发文件，也不用语音回复。",
      trigger: "群里或私聊光甩链接",
      example: "（粘贴抖音或 B站分享链接）",
    },
    {
      id: "song-request",
      name: "点歌",
      category: "娱乐" as const,
      desc: "报歌名点歌，返回歌曲信息和试听链接。",
      trigger: "说「点歌 + 歌名」",
      example: "点歌 感谢你曾来过",
    },
    {
      id: "voice-sing",
      name: "语音唱歌",
      category: "娱乐" as const,
      desc: "点名让它唱，用 QQ 语音条唱给你听，私聊群聊都行。",
      trigger: "说「唱一首 + 歌名」",
      example: "唱一首《感谢你曾来过》",
    },
    {
      id: "meme",
      name: "梗百科",
      category: "娱乐" as const,
      desc: "看不懂的网络梗丢给它，讲清出处和意思。",
      trigger: "问「这个梗什么意思」",
      example: "这个梗什么意思：始终败在Muse",
    },
    {
      id: "mood",
      name: "今日心情",
      category: "娱乐" as const,
      desc: "每天一份心情签，看看今天适合干什么。",
      trigger: "发「今日心情」",
      example: "今日心情",
    },
    {
      id: "poke",
      name: "戳一戳",
      category: "娱乐" as const,
      desc: "让 OneBot 去戳一戳某个人；别人戳它，它也会反戳、回话或发个表情。",
      trigger: "对 Muse 说「戳一下谁」",
      example: "让 OneBot 戳一下我",
    },
    {
      id: "image-gen",
      name: "生图",
      category: "创作" as const,
      desc: "描述想要的画面，它画好发回 QQ，群里 @ 它画也行。",
      trigger: "说「画个 + 描述」",
      example: "@OneBot 画个圣诞树",
    },
    {
      id: "send-image",
      name: "发图片",
      category: "创作" as const,
      desc: "把图片发到私聊或群里，生好的图、找好的图都能直接发。",
      trigger: "对 Muse 说发到哪",
      example: "把这张图发到示例群",
    },
    {
      id: "send-voice",
      name: "发语音条",
      category: "创作" as const,
      desc: "把一段话做成语音条发出去，不只是回复，主动发也行。",
      trigger: "对 Muse 说内容和去向",
      example: "用语音跟群里说一声晚安",
    },
    {
      id: "friend-list",
      name: "好友列表查看",
      category: "管理" as const,
      desc: "查看 OneBot 当前的好友列表，确认谁加了它。",
      trigger: "对 Muse 说",
      example: "看看 OneBot 的好友列表",
    },
    {
      id: "group-list",
      name: "群列表查看",
      category: "管理" as const,
      desc: "查看 OneBot 现在在哪些群里，拉群后确认进没进去。",
      trigger: "对 Muse 说",
      example: "看看 OneBot 现在在哪些群里",
    },
    {
      id: "group-members",
      name: "群成员查看",
      category: "管理" as const,
      desc: "查看某个群的成员名单，找人、确认谁在群里都方便。",
      trigger: "对 Muse 说群名",
      example: "看看示例群里都有谁",
    },
    {
      id: "recall",
      name: "撤回消息",
      category: "管理" as const,
      desc: "撤回 OneBot 刚发错的消息，私聊群聊都能撤。",
      trigger: "对 Muse 说撤回哪条",
      example: "把 OneBot 刚发的那条撤回",
    },
    {
      id: "mute",
      name: "群禁言 / 解禁",
      category: "管理" as const,
      desc: "OneBot 是群管理员时，可以禁言刷屏的、也能提前解禁。",
      trigger: "对 Muse 说谁和多久（需管理员）",
      example: "把群里刷屏的禁言 10 分钟",
    },
    {
      id: "friend-request",
      name: "好友申请处理",
      category: "管理" as const,
      desc: "有人加 OneBot 好友时，同意或拒绝都由 Muse 处理。",
      trigger: "对 Muse 说同意 / 拒绝",
      example: "有人加 OneBot 就同意",
    },
    {
      id: "group-invite",
      name: "群邀请处理",
      category: "管理" as const,
      desc: "收到拉群邀请时确认进不进，进群后自动开始守群。",
      trigger: "对 Muse 说进 / 不进",
      example: "把 OneBot 拉进这个群",
    },
    {
      id: "history",
      name: "消息记录查询",
      category: "工具" as const,
      desc: "查私聊或群里的历史消息，找之前聊过的内容。",
      trigger: "对 Muse 说查什么",
      example: "查一下群里昨天聊的圣诞树",
    },
    {
      id: "status-check",
      name: "在线状态检查",
      category: "管理" as const,
      desc: "随时确认 OneBot 在不在线、接口通不通。",
      trigger: "对 Muse 说",
      example: "OneBot 还在线吗",
    },
    {
      id: "auto-login",
      name: "自动登录续期",
      category: "管理" as const,
      desc: "自动登录已开启，服务器重启后自己登回来，不用每次扫码。",
      trigger: "自动，已开启",
      example: "确认 OneBot 自动登录开着",
    },
    {
      id: "offline-alert",
      name: "掉线提醒",
      category: "管理" as const,
      desc: "OneBot 掉线时提醒你，并说明怎么重新扫码登录恢复。",
      trigger: "自动监测掉线",
      example: "OneBot 掉线了提醒我",
    },
    {
      id: "image-understand",
      name: "看图识图",
      category: "聊天" as const,
      desc: "发图片或表情包给它，能看懂内容并接话答疑，私聊群聊都行。",
      trigger: "私聊或群里发图",
      example: "（发一张图）这是什么",
    },
    {
      id: "voice-understand",
      name: "听语音",
      category: "聊天" as const,
      desc: "语音条不用打字，发过去它听懂内容直接回，按语音/文字二选一频率回复。",
      trigger: "发语音条",
      example: "（发一条语音）",
    },
    {
      id: "qq-emoji",
      name: "真 QQ 表情",
      category: "娱乐" as const,
      desc: "回复自动带真 QQ 表情，不再是干巴巴的文字，群里水群更像真人。",
      trigger: "自动，聊天时带上",
      example: "来个旺柴表情",
    },
    {
      id: "long-memory",
      name: "长期记忆",
      category: "聊天" as const,
      desc: "记忆已开启记事，单独成模块：分群分人不串话、只记事实带原话依据、敏感信息不记、旧记忆淡忘、新事实覆盖旧的；只回 5 分钟内的消息。点左侧导航「记忆」进入模块查看和手动管理。",
      trigger: "正常聊天就会记 / 说「记住……」",
      example: "你还记得我上次说的吗",
    },
    {
      id: "recognize-people",
      name: "认人",
      category: "聊天" as const,
      desc: "分得清群里谁在说话，对不同的人用不同的称呼和语气。",
      trigger: "自动，群聊私聊都认",
      example: "@OneBot 我是谁",
    },
    {
      id: "mood-tone",
      name: "心境语气",
      category: "聊天" as const,
      desc: "按当下心情和聊天气氛调整回复语气和语音语气，不机械复读。",
      trigger: "自动，聊天时体现",
      example: "今天有点累",
    },
    {
      id: "meme-gen",
      name: "表情包生成",
      category: "创作" as const,
      desc: "说一句想要的沙雕表情包，它现做一张发回 QQ。",
      trigger: "说「做个表情包 + 描述」",
      example: "做个表情包：始终败在Muse",
    },
    {
      id: "sleep-reminder",
      name: "定时催睡觉",
      category: "工具" as const,
      desc: "每晚 23:30 在 QQ 私聊催你睡觉，文字 + 语音双发。已启用。",
      trigger: "自动，每晚 23:30",
      example: "今晚别催我睡觉",
    },
    {
      id: "wake-up",
      name: "定时叫起床",
      category: "工具" as const,
      desc: "每天 07:00 在 QQ 私聊叫你起床，文字 + 语音双发。已启用。",
      trigger: "自动，每天 07:00",
      example: "明天晚点叫我",
    },
    {
      id: "group-feedback-daily",
      name: "群反馈每日汇总",
      category: "管理" as const,
      desc: "暂时只收集 示例反馈群一个群的反馈，其他群先不收集。24 小时收集，每天早上 08:00 汇总推送到手机；同样的问题自己优化合并表述、只记录一次，跨天去重、不重复记录、不重复推送，无新增只推一句无新增。管理员 解答过的问题记「已解决」并写清解决办法，后面有人遇到同样问题按记录直接在群里解答告知，没记录/不确定不编解法；管理员 只说明状态的记「已知状态」，不冒充已解决；每收集一条新反馈，都在群里回复已记录，重复反馈不重复回复。已启用。",
      trigger: "自动，只收 示例反馈群 · 24 小时收集、每天 08:00 推送",
      example: "示例群里最近有什么反馈",
    },
  ],
};

export const Actions = {
  getPanel: defineAction({
    description:
      "Returns the OneBot QQ bot AstrBot-style control panel: example snapshot (QQ online via SnowLuma bridge, 4 groups, inbox backlog 0, processing 0, ghost-reply pity-dice state per group — GroupA next 60% after 5 misses, GroupB next 10% after 2 hits, 示例群 next 20% — 29 plugins with 9 enabled including character selfie), saved control config (welcome/farewell per-group switches, cold-topic switch, ghost cooldown/daily limit, dice initial percent, and per-group next-roll win percent sliders — diceNext示例群Percent/diceNextTestPercent/diceNextGroupAPercent/diceNextGroupBPercent, 1–100, not the initial percent; a saved value differing from the snapshot next percent is pending sync, and after syncing to the bot that group's next roll uses it, then normal +10% on miss / reset to initial on hit), Aliyun deployment, memory module, feedback entries, rules, logs, stats inputs, the full skill menu, and navOrder — the user's saved custom drag-reorder of the 12 left-sidebar modules (display order only, saved via saveNavOrder).",
    request: z.object({}),
    response: z.object({
      botName: z.string(),
      status: z.literal("online"),
      statusLabel: z.string(),
      updatedAt: z.string(),
      summary: z.string(),
      dutyStatus: z.string(),
      senses: z.array(
        z.object({
          emoji: z.string(),
          sense: z.string(),
          ability: z.string(),
          how: z.string(),
        }),
      ),
      account: z.object({
        nickname: z.string(),
        statusLabel: z.string(),
        autoLoginLabel: z.string(),
        deploymentLabel: z.string(),
        friendCountLabel: z.string(),
        groupCountLabel: z.string(),
        rescanExample: z.string(),
        rescanSteps: z.array(z.string()),
        riskNote: z.string(),
      }),
      schedules: z.array(
        z.object({ name: z.string(), time: z.string(), text: z.string() }),
      ),
      groupFeedback: z.object({
        title: z.string(),
        statusLabel: z.string(),
        pushTimeLabel: z.string(),
        groupLabel: z.string(),
        summary: z.string(),
        collectAnswer: z.object({ question: z.string(), answer: z.string() }),
        lastUpdatedAt: z.number().nullable(),
        entries: z.array(feedbackEntrySchema),
        categories: z.array(
          z.object({
            id: z.string(),
            name: z.string(),
            desc: z.string(),
            items: z.array(
              z.object({
                title: z.string(),
                text: z.string(),
                example: z.string().optional(),
              }),
            ),
          }),
        ),
      }),
      memoryModule: z.object({
        title: z.string(),
        statusLabel: z.string(),
        scopeLabel: z.string(),
        summary: z.string(),
        hardRule: z.object({ question: z.string(), answer: z.string() }),
        sources: z.array(
          z.object({ name: z.string(), note: z.string(), url: z.string() }),
        ),
        entries: z.array(memoryEntrySchema),
        categories: z.array(
          z.object({
            id: z.string(),
            name: z.string(),
            desc: z.string(),
            items: z.array(
              z.object({
                title: z.string(),
                text: z.string(),
                example: z.string().optional(),
              }),
            ),
          }),
        ),
      }),
      deployment: z.array(z.object({ label: z.string(), value: z.string() })),
      serverTrial: z.object({
        providerLabel: z.string(),
        planLabel: z.string(),
        startedAt: z.string(),
        expiresAt: z.string(),
        reminderAt: z.string(),
        note: z.string(),
      }),
      rules: z.array(z.object({ title: z.string(), text: z.string() })),
      triggers: z.array(
        z.object({ title: z.string(), desc: z.string(), example: z.string() }),
      ),
      features: z.array(featureSchema),
      chatConstraints: chatConstraintsResponse,
      // 左侧导航模块的自定义拖动排序（页面 id 数组，含全部 12 个模块）。
      navOrder: z.array(navPageIdSchema),
      control: z.object({
        snapshotAt: z.string(),
        online: z.boolean(),
        bridgeLabel: z.string(),
        qqVersionLabel: z.string(),
        processedMessages: z.number(),
        inboxBacklog: z.number(),
        inboxProcessing: z.number(),
        inboxClearedCount: z.number().nullable(),
        inboxLastClearedAt: z.number().nullable(),
        inboxCleanupNote: z.string().nullable(),
        groups: z.array(
          z.object({
            id: z.string(),
            name: z.string(),
            note: z.string(),
            welcomeEnabled: z.boolean(),
            farewellEnabled: z.boolean(),
            diceNextPercent: z.number(),
            diceRolls: z.number(),
            diceHits: z.number(),
            diceNote: z.string(),
          }),
        ),
        ghost: z.object({
          scoreThreshold: z.number(),
          quietLabel: z.string(),
          diceStepPercent: z.number(),
          diceCapPercent: z.number(),
          scoring: z.array(
            z.object({ label: z.string(), points: z.string() }),
          ),
          qualifiedNote: z.string(),
        }),
        welcomeTemplate: z.string(),
        farewellTemplate: z.string(),
        coldTopic: z.object({
          quietHours: z.number(),
          windowLabel: z.string(),
          dailyPerGroup: z.number(),
          note: z.string(),
        }),
        fastChat: z.object({
          checkedAt: z.string(),
          providers: z.array(
            z.object({
              id: z.string(),
              name: z.string(),
              statusLabel: z.string(),
              connected: z.boolean(),
              note: z.string(),
            }),
          ),
          models: z.array(
            z.object({
              id: z.string(),
              provider: z.string(),
              latencyLabel: z.string(),
              note: z.string(),
              selectable: z.boolean(),
            }),
          ),
        }),
        linkParseSteps: z.array(z.string()),
        logs: z.array(
          z.object({
            timeLabel: z.string(),
            level: z.string(),
            group: z.string(),
            text: z.string(),
          }),
        ),
        config: controlConfigResponse,
      }),
    }),
    async handler(ctx) {
      const chatConstraints = await loadChatConstraints(ctx);
      const controlConfig = await loadControlConfig(ctx);
      const entries = await loadFeedbackEntries(ctx);
      const feedbackLastUpdatedAt = await loadFeedbackLastUpdated(ctx);
      const memoryEntries = await loadMemoryEntries(ctx);
      const inboxState = await loadInboxState(ctx);
      const navOrder = await loadNavOrder(ctx);
      return {
        ...PANEL,
        groupFeedback: {
          ...PANEL.groupFeedback,
          entries,
          lastUpdatedAt: feedbackLastUpdatedAt,
        },
        memoryModule: { ...PANEL.memoryModule, entries: memoryEntries },
        rules: [...PANEL.rules, chatConstraintsRule(chatConstraints)],
        chatConstraints,
        navOrder,
        control: {
          ...CONTROL_SNAPSHOT,
          inboxBacklog: inboxState.backlog ?? CONTROL_SNAPSHOT.inboxBacklog,
          inboxClearedCount: inboxState.clearedCount,
          inboxLastClearedAt: inboxState.lastClearedAt,
          inboxCleanupNote: inboxState.lastNote,
          groups: CONTROL_SNAPSHOT.groups.map((g) => ({
            ...g,
            welcomeEnabled:
              g.id === "tiktoh"
                ? controlConfig.welcome示例群
                : g.id === "test"
                  ? controlConfig.welcomeTest
                  : g.id === "qingqi1"
                    ? controlConfig.welcomeGroupA
                    : controlConfig.welcomeGroupB,
            farewellEnabled:
              g.id === "tiktoh"
                ? controlConfig.farewell示例群
                : g.id === "test"
                  ? controlConfig.farewellTest
                  : g.id === "qingqi1"
                    ? controlConfig.farewellGroupA
                    : controlConfig.farewellGroupB,
          })),
          config: controlConfig,
        },
      };
    },
  }),

  saveChatConstraints: defineAction({
    description:
      "Saves the manually adjusted OneBot chat constraint values (voice/text reply frequency, cooldown, daily active limit, reply length, night quiet hours, anti-repeat, dedupe) so they persist in the panel.",
    request: chatConstraintsSchema,
    response: chatConstraintsResponse,
    async handler(ctx, args) {
      return storeChatConstraints(ctx, args);
    },
  }),

  resetChatConstraints: defineAction({
    description:
      "Restores the OneBot chat constraint values to the approved defaults and persists them.",
    request: z.object({}),
    response: chatConstraintsResponse,
    async handler(ctx) {
      return storeChatConstraints(ctx, DEFAULT_CHAT_CONSTRAINTS);
    },
  }),

  saveControlConfig: defineAction({
    description:
      "Saves the control-panel switches and sliders (per-group welcome/farewell switches for 示例反馈群/测试群/示例群A/示例群B, cold-topic switch, ghost-reply cooldown minutes, daily limit per group, pity-dice initial percent, each group's next-roll win percent 1–100 — not the initial percent — and the fast-chat model settings fastChatEnabled / fastChatPrimaryModel / fastChatBackupModel, full model names — glm-4-flash (Zhipu, connected, free, current primary) or one of the 5 SiliconFlow free models (balance insufficient, backup; current backup THUDM/GLM-4-9B-0414), primary and backup must differ; no API key value is ever stored in the panel) so they persist in the panel; after saving, changed values enter the pending-sync list and are to be synced to the relay config by Muse (fast-chat fields via sync_fast_chat.py into relay fast_chat.json) — once synced, that group's next dice roll uses the saved next percent, then increments +10% on a miss or resets to the initial percent on a hit as usual, and group small talk uses the saved primary/backup fast models (or Muse when fastChatEnabled is off).",
    request: controlConfigSchema,
    response: controlConfigResponse,
    async handler(ctx, args) {
      const saved = await storeControlConfig(ctx, args);
      ctx.invalidateQueries({ queryKey: ["panel"] });
      return saved;
    },
  }),

  saveNavOrder: defineAction({
    description:
      "Saves the user's custom drag-reorder of the left sidebar navigation modules (all 12 page ids: overview/groups/ghost/welcome/cold/plugins/keys/memory/feedback/logs/stats/skills, each exactly once) so the panel keeps that module order on every open; this only changes panel display order — it is not part of the bot control config and needs no sync to the robot.",
    request: z.object({
      order: z
        .array(navPageIdSchema)
        .length(NAV_PAGE_IDS.length)
        .refine((order) => new Set(order).size === order.length, {
          message: "导航排序里每个模块只能出现一次。",
        }),
    }),
    response: z.object({
      order: z.array(navPageIdSchema),
      savedAt: z.number(),
    }),
    async handler(ctx, args) {
      const saved = await storeNavOrder(ctx, args.order);
      ctx.invalidateQueries({ queryKey: ["panel"] });
      return saved;
    },
  }),

  addFeedbackEntries: defineAction({
    description:
      "Adds collected 示例反馈群 feedback entries into the 示例问题库 (date, issue, reporter, reported time, status 待汇总/已知状态/待补充/已汇总/已解决, optional solution 解决办法, note): when 管理员 has answered an issue with a concrete fix, record status 已解决 with the solution written out so the bot can answer the same issue later from the record; 管理员 merely explaining the state is 已知状态, never 已解决. Exact duplicates are skipped, a 已解决 entry matching an existing issue updates that entry instead of duplicating it, and the same issue in different words must be merged into one entry recorded once, so the daily 08:00 summary task can safely re-run.",
    request: z.object({
      entries: z.array(feedbackEntryInput).min(1).max(200),
    }),
    response: z.object({
      added: z.number(),
      skipped: z.number(),
      total: z.number(),
    }),
    async handler(ctx, args) {
      return insertFeedbackEntries(ctx, args.entries);
    },
  }),

  recordCollectedFeedback: defineAction({
    description:
      "Records the result of one 示例反馈群 feedback collection run (立即采集 button or daily 08:00 summary): pass newly collected entries (merged/optimized wording, same issue recorded once; exact duplicates skipped) plus any existing issue 管理员 has since answered as status 已解决 with solution 解决办法 (updates the original entry), or an empty entries array with a note when there is nothing new.",
    request: z.object({
      entries: z.array(feedbackEntryInput).max(200),
      note: z.string().trim().max(500).optional(),
    }),
    response: z.object({
      added: z.number(),
      skipped: z.number(),
      total: z.number(),
      note: z.string().nullable(),
    }),
    async handler(ctx, args) {
      const result = await insertFeedbackEntries(ctx, args.entries);
      // 采集跑完就算更新过一次：哪怕没有新条目，「最近更新」也刷新到这次采集时间。
      await touchFeedbackUpdated(ctx);
      ctx.invalidateQueries({ queryKey: ["panel"] });
      return { ...result, note: args.note?.trim() ? args.note : null };
    },
  }),

  collectFeedbackNow: defineAction({
    description:
      "立即采集：starts a background task where Muse checks the 示例反馈群 QQ group right now for new problem feedback and 管理员 answers not yet recorded in this panel, replies 已记录 in the group for each new entry (with the solution when 管理员 already answered), answers repeat issues from recorded solutions, and writes results back via recordCollectedFeedback (same issue merged and recorded once; 管理员-answered issues recorded 已解决 with solution).",
    request: z.object({}),
    response: z.object({
      started: z.boolean(),
      taskId: z.string().nullable(),
      existingCount: z.number(),
      message: z.string(),
    }),
    async handler(ctx) {
      const existing = await loadFeedbackEntries(ctx);
      const nowLabel = new Intl.DateTimeFormat("zh-CN", {
        timeZone: "Asia/Shanghai",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).format(new Date());
      const recordedList =
        existing.length === 0
          ? "（面板里还没有已记录的反馈）"
          : existing
              .slice(0, 60)
              .map(
                (e) =>
                  `- ${e.date} ${e.reportedTime} ${e.reporter}：${e.issue}【${e.status}】${
                    e.solution ? ` 解决办法：${e.solution}` : ""
                  }`,
              )
              .join("\n");
      const task = await ctx.agent.spawnTask(
        [
          `现在是 ${nowLabel}（Asia/Shanghai）。用户在 OneBot机器人面板的「群反馈每日汇总」模块里点了「立即采集」，要你马上去 QQ 群「示例反馈群」看一下最近有没有新的问题反馈和 管理员 的新解答，并按 示例问题库规则记进面板（管理员 解答过的记已解决+解决办法）。`,
          "",
          "怎么做：",
          "1. 用你平时收集这个群反馈的渠道（OneBot / SnowLuma 桥那套）读 示例反馈群最近的群消息。重点看下面已记录清单里最新一条时间之后的新消息，同时扫一遍过去 24 小时防漏。只收集群成员反馈的真实使用问题（bug、功能异常、体验问题），闲聊、机器人自己的消息不算；同时留意 管理员 对新旧问题的解答。",
          "2. 和下面已记录清单逐条比对去重：同样的问题（哪怕换了说法、换了人说）自己优化合并表述、只记录一次，不重复记录、不重复回复已记录。清单里已有的不要再记，例外见第 3 条。",
          "3. 管理员 解答规则：管理员 给了明确解决办法的问题记「已解决」，并把解决办法写清（谁确认恢复了也写上）；管理员 后来解答了清单里已记录的问题，也要写回一条同表述的「已解决」条目带 solution，面板会更新原条目、不重复记。管理员 只说明状态（比如功能暂时被砍、确认问题存在）、没给解决办法的记「已知状态」，不冒充已解决。没记录、没把握的解法不编。",
          "4. 群里回复：每收集到一条新的反馈，就在 示例反馈群里回复一次已记录，模板「收到✅ 这条已记录进群反馈汇总：<问题要点>」；管理员 已解答的用模板「收到✅ 这条已记录，管理员 已解答：<解决办法>，记为已解决」；有人遇到清单里已解决的问题，直接按记录的解决办法解答，模板「这个问题 管理员 解答过✅ <解决办法>，你按这个试试」，不用等 @。重复反馈不回复已记录。回复失败也不要因此放弃记录，把失败情况写进 note。",
          "5. 最后把结果写回面板：entries 里放这次新收集的条目（和 管理员 新解答的已记录问题），每条含 date（YYYY-MM-DD）、issue（优化合并后的表述；更新已记录问题时与清单原表述一致）、reporter（提出者群昵称）、reportedTime（群里提出的时间 HH:MM 或区间）、status（一般「待汇总」；管理员 已解答用「已解决」；已知状态的问题用「已知状态」；没说清具体问题的用「待补充」）、solution（status 为「已解决」时必填，写清 管理员 的解决办法）、note（可空，如谁确认过、合并了哪几条）、source（写「立即采集 " +
            nowLabel +
            " · 示例反馈群」）。",
          "6. 如果群里没有新问题反馈、管理员 也没有新解答，entries 传空数组，note 写清你看了哪段时间、没有新反馈。不要编造反馈和解法，没有就是没有。",
          "",
          `面板里已记录的反馈（共 ${existing.length} 条，最新在前，最多列 60 条）：`,
          recordedList,
        ].join("\n"),
        { expectsAction: "recordCollectedFeedback" },
      );
      if (!task.ok) {
        throw new Error(
          `立即采集没启动起来：${task.error}。稍后再点一次试试。`,
        );
      }
      return {
        started: true,
        taskId: task.taskId,
        existingCount: existing.length,
        message:
          "已派Muse去 示例反馈群看最近的反馈，新问题记下后会自动出现在这里。",
      };
    },
  }),

  getCollectFeedbackStatus: defineAction({
    description:
      "Checks whether a 立即采集 background task (started by collectFeedbackNow) is still queued/running or has completed/failed, so the panel can refresh the collected feedback list when it finishes.",
    request: z.object({ taskId: z.string().trim().min(1).max(200) }),
    response: z.object({
      status: z.enum(["queued", "running", "completed", "failed", "not_found"]),
      statusMessage: z.string().nullable(),
    }),
    async handler(ctx, args) {
      const result = await ctx.agent.status(args.taskId);
      return {
        status: result.status,
        statusMessage: result.statusMessage ?? result.failureReason ?? null,
      };
    },
  }),

  recordInboxCleanup: defineAction({
    description:
      "Records the result of one inbox 立即清理 run: how many queued messages were cleared, the verified remaining inbox backlog (null when it could not be verified — the panel then keeps the previous number instead of inventing one), and a short note; updates the inbox 积压 card.",
    request: z.object({
      clearedCount: z.number().int().min(0).max(100000).nullable(),
      remainingBacklog: z.number().int().min(0).max(100000).nullable(),
      note: z.string().trim().min(1).max(500),
    }),
    response: z.object({
      inboxBacklog: z.number(),
      clearedCount: z.number().nullable(),
      lastClearedAt: z.number(),
      note: z.string(),
    }),
    async handler(ctx, args) {
      const previous = await loadInboxState(ctx);
      const lastClearedAt = Date.now();
      const backlog = args.remainingBacklog ?? previous.backlog;
      const db = ctx.db<typeof schema>();
      await db
        .insert(schema.inboxState)
        .values({
          id: 1,
          backlog,
          clearedCount: args.clearedCount,
          lastClearedAt,
          lastNote: args.note,
        })
        .onConflictDoUpdate({
          target: schema.inboxState.id,
          set: {
            backlog,
            clearedCount: args.clearedCount,
            lastClearedAt,
            lastNote: args.note,
          },
        });
      ctx.invalidateQueries({ queryKey: ["panel"] });
      return {
        inboxBacklog: backlog ?? CONTROL_SNAPSHOT.inboxBacklog,
        clearedCount: args.clearedCount,
        lastClearedAt,
        note: args.note,
      };
    },
  }),

  clearInboxNow: defineAction({
    description:
      "立即清理：starts a background task where Muse clears the OneBot bot's inbox backlog right now (discards expired/duplicate/already-handled queued messages without replying to stale ones, finishes anything still fresh that clearly needs a reply), verifies the remaining backlog, and writes the result back via recordInboxCleanup so the inbox 积压 card updates.",
    request: z.object({}),
    response: z.object({
      started: z.boolean(),
      taskId: z.string().nullable(),
      message: z.string(),
    }),
    async handler(ctx) {
      const inboxState = await loadInboxState(ctx);
      const currentBacklog =
        inboxState.backlog ?? CONTROL_SNAPSHOT.inboxBacklog;
      const nowLabel = new Intl.DateTimeFormat("zh-CN", {
        timeZone: "Asia/Shanghai",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).format(new Date());
      const task = await ctx.agent.spawnTask(
        [
          `现在是 ${nowLabel}（Asia/Shanghai）。用户在 OneBot机器人面板的「inbox 积压」模块里点了「立即清理」（面板当前显示积压 ${currentBacklog} 条），要你马上去把机器人 inbox 里排队没处理的消息清掉。`,
          "",
          "怎么做：",
          "1. 用你平时巡查机器人的渠道（OneBot / SnowLuma 桥那套）查看当前 inbox 队列里实际积压的消息，先核对真实条数（面板数字是快照，可能已过期，以你核对到的为准）。",
          "2. 清理规则：超过 5 分钟的过期消息、重复消息、已经处理过的，直接丢弃清掉，不回复陈年旧消息；仍在 5 分钟内、且明确需要回复的（@、明确提问、链接解析、工具包等），正常处理完再清出队列，不要误删。闲聊类积压按幽灵接话/聊天约束规则该丢就丢。",
          "3. 清理时不要顺带改其他配置、不要重启服务，除非队列本身卡死且不重启清不掉——那种情况先把原因写进 note，不要擅自重启。",
          "4. 清完后重新核对 inbox 剩余积压条数，然后把结果写回面板：clearedCount 写这次实际清掉的条数（处理完的也算清出队列，可在 note 里分开说明），remainingBacklog 写核对到的剩余条数，note 用一句话说明清了什么、剩什么。",
          "5. 如果查不到队列、清不掉、或核对不到剩余条数，不要编造数字：clearedCount / remainingBacklog 核对不到的传 null，note 写清卡在哪一步。没有积压也照实写 clearedCount 0、remainingBacklog 0。",
        ].join("\n"),
        { expectsAction: "recordInboxCleanup" },
      );
      if (!task.ok) {
        throw new Error(
          `立即清理没启动起来：${task.error}。稍后再点一次试试。`,
        );
      }
      return {
        started: true,
        taskId: task.taskId,
        message:
          "已派Muse去清 inbox 积压，清完核对到的剩余条数会自动更新到这张卡上。",
      };
    },
  }),

  getClearInboxStatus: defineAction({
    description:
      "Checks whether an inbox 立即清理 background task (started by clearInboxNow) is still queued/running or has completed/failed, so the panel can refresh the inbox 积压 card when it finishes.",
    request: z.object({ taskId: z.string().trim().min(1).max(200) }),
    response: z.object({
      status: z.enum(["queued", "running", "completed", "failed", "not_found"]),
      statusMessage: z.string().nullable(),
    }),
    async handler(ctx, args) {
      const result = await ctx.agent.status(args.taskId);
      return {
        status: result.status,
        statusMessage: result.statusMessage ?? result.failureReason ?? null,
      };
    },
  }),

  createFeedbackEntry: defineAction({
    description:
      "Manually adds one 示例问题库 entry from the panel's 手动管理记录 module (date, issue, reporter, reported time, status incl. 已解决, solution 解决办法 required when 已解决, optional note); rejects an exact duplicate by date+issue+reporter+time.",
    request: feedbackEntryInput.omit({ source: true }),
    response: z.object({ entry: feedbackEntrySchema, total: z.number() }),
    async handler(ctx, args) {
      assertFeedbackSolution(args);
      const db = ctx.db<typeof schema>();
      const inserted = await db
        .insert(schema.feedbackEntries)
        .values({
          date: args.date,
          issue: args.issue,
          reporter: args.reporter,
          reportedTime: args.reportedTime,
          status: args.status,
          solution: args.solution?.trim() ? args.solution : null,
          note: args.note?.trim() ? args.note : null,
          source: "手动添加",
          createdAt: Date.now(),
        })
        .onConflictDoNothing()
        .returning();
      const row = inserted[0];
      if (!row) {
        throw new Error(
          "这条记录已存在（同日期、同问题、同提出者、同时间），不用重复添加。",
        );
      }
      const { createdAt: _createdAt, ...entry } = row;
      await touchFeedbackUpdated(ctx);
      const all = await loadFeedbackEntries(ctx);
      return { entry, total: all.length };
    },
  }),

  updateFeedbackEntry: defineAction({
    description:
      "Manually edits one 示例问题库 entry by id from the panel's 手动管理记录 module; all fields (date, issue, reporter, reported time, status incl. 已解决, solution 解决办法 required when 已解决, note) can change, the original source label is kept.",
    request: feedbackEntryInput.omit({ source: true }).extend({
      id: z.number().int().positive(),
    }),
    response: z.object({ entry: feedbackEntrySchema, total: z.number() }),
    async handler(ctx, args) {
      assertFeedbackSolution(args);
      const db = ctx.db<typeof schema>();
      const existing = await db
        .select({ id: schema.feedbackEntries.id })
        .from(schema.feedbackEntries)
        .where(eq(schema.feedbackEntries.id, args.id))
        .limit(1);
      if (!existing[0]) {
        throw new Error("这条记录不存在了，可能刚被删除，刷新面板看看。");
      }
      let updated;
      try {
        updated = await db
          .update(schema.feedbackEntries)
          .set({
            date: args.date,
            issue: args.issue,
            reporter: args.reporter,
            reportedTime: args.reportedTime,
            status: args.status,
            solution: args.solution?.trim() ? args.solution : null,
            note: args.note?.trim() ? args.note : null,
          })
          .where(eq(schema.feedbackEntries.id, args.id))
          .returning();
      } catch {
        throw new Error(
          "改完会和另一条记录完全重复（同日期、同问题、同提出者、同时间），换个说法或直接删掉重复的那条。",
        );
      }
      const row = updated[0];
      if (!row) {
        throw new Error("这条记录不存在了，可能刚被删除，刷新面板看看。");
      }
      const { createdAt: _createdAt, ...entry } = row;
      await touchFeedbackUpdated(ctx);
      const all = await loadFeedbackEntries(ctx);
      return { entry, total: all.length };
    },
  }),

  deleteFeedbackEntry: defineAction({
    description:
      "Deletes exactly one feedback entry by id from the panel's 手动管理记录 module (the UI asks for confirmation first) and returns the remaining total.",
    request: z.object({ id: z.number().int().positive() }),
    response: z.object({ deletedId: z.number(), total: z.number() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const deleted = await db
        .delete(schema.feedbackEntries)
        .where(eq(schema.feedbackEntries.id, args.id))
        .returning({ id: schema.feedbackEntries.id });
      if (!deleted[0]) {
        throw new Error("这条记录不存在了，可能刚被删除，刷新面板看看。");
      }
      await touchFeedbackUpdated(ctx);
      const all = await loadFeedbackEntries(ctx);
      return { deletedId: args.id, total: all.length };
    },
  }),

  addMemoryEntries: defineAction({
    description:
      "Adds memory entries into the 记忆系统 module (scope 主人/私聊/群/群成员/群规, target 群名或人名, category 事实/喜好/关系/群规/事项/其他, content, optional evidence 原话依据, status 生效中/已淡忘/已覆盖); exact duplicates by scope+target+content are skipped and sensitive values (密码/身份证/银行卡/验证码) are rejected, so the bot/Muse can safely record facts without串话.",
    request: z.object({
      entries: z.array(memoryEntryInput).min(1).max(200),
    }),
    response: z.object({
      added: z.number(),
      skipped: z.number(),
      total: z.number(),
    }),
    async handler(ctx, args) {
      return insertMemoryEntries(ctx, args.entries);
    },
  }),

  createMemoryEntry: defineAction({
    description:
      "Manually adds one memory entry from the 记忆系统 module (scope, target, category, content, optional evidence, status); rejects exact duplicates and sensitive values (密码/身份证/银行卡/验证码).",
    request: memoryEntryInput.omit({ source: true }),
    response: z.object({ entry: memoryEntrySchema, total: z.number() }),
    async handler(ctx, args) {
      assertNotSensitive(args);
      const db = ctx.db<typeof schema>();
      const now = Date.now();
      const inserted = await db
        .insert(schema.memoryEntries)
        .values({
          scope: args.scope,
          target: args.target,
          category: args.category,
          content: args.content,
          evidence: args.evidence?.trim() ? args.evidence : null,
          status: args.status,
          source: "手动添加",
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoNothing()
        .returning();
      const row = inserted[0];
      if (!row) {
        throw new Error(
          "这条记忆已存在（同范围、同对象、同内容），不用重复添加。",
        );
      }
      const { createdAt: _createdAt, ...entry } = row;
      const all = await loadMemoryEntries(ctx);
      return { entry, total: all.length };
    },
  }),

  updateMemoryEntry: defineAction({
    description:
      "Manually edits one memory entry by id from the 记忆系统 module; scope, target, category, content, evidence and status （生效中/已淡忘/已覆盖） can all change, the original source label is kept, sensitive values are rejected.",
    request: memoryEntryInput.omit({ source: true }).extend({
      id: z.number().int().positive(),
    }),
    response: z.object({ entry: memoryEntrySchema, total: z.number() }),
    async handler(ctx, args) {
      assertNotSensitive(args);
      const db = ctx.db<typeof schema>();
      const existing = await db
        .select({ id: schema.memoryEntries.id })
        .from(schema.memoryEntries)
        .where(eq(schema.memoryEntries.id, args.id))
        .limit(1);
      if (!existing[0]) {
        throw new Error("这条记忆不存在了，可能刚被删除，刷新面板看看。");
      }
      let updated;
      try {
        updated = await db
          .update(schema.memoryEntries)
          .set({
            scope: args.scope,
            target: args.target,
            category: args.category,
            content: args.content,
            evidence: args.evidence?.trim() ? args.evidence : null,
            status: args.status,
            updatedAt: Date.now(),
          })
          .where(eq(schema.memoryEntries.id, args.id))
          .returning();
      } catch {
        throw new Error(
          "改完会和另一条记忆完全重复（同范围、同对象、同内容），换个说法或直接删掉重复的那条。",
        );
      }
      const row = updated[0];
      if (!row) {
        throw new Error("这条记忆不存在了，可能刚被删除，刷新面板看看。");
      }
      const { createdAt: _createdAt, ...entry } = row;
      const all = await loadMemoryEntries(ctx);
      return { entry, total: all.length };
    },
  }),

  deleteMemoryEntry: defineAction({
    description:
      "Deletes exactly one memory entry by id from the 记忆系统 module (the UI asks for confirmation first) and returns the remaining total.",
    request: z.object({ id: z.number().int().positive() }),
    response: z.object({ deletedId: z.number(), total: z.number() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const deleted = await db
        .delete(schema.memoryEntries)
        .where(eq(schema.memoryEntries.id, args.id))
        .returning({ id: schema.memoryEntries.id });
      if (!deleted[0]) {
        throw new Error("这条记忆不存在了，可能刚被删除，刷新面板看看。");
      }
      const all = await loadMemoryEntries(ctx);
      return { deletedId: args.id, total: all.length };
    },
  }),
} satisfies ActionsModule;
