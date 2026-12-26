import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SafeAreaTopScrim } from "@hatch/space-sdk/client";
import {
  Activity,
  AlarmClock,
  ArrowLeft,
  AudioLines,
  AudioWaveform,
  BellRing,
  BookOpenText,
  Bot,
  Brain,
  CalendarCheck,
  Camera,
  Cat,
  Check,
  ChevronRight,
  ClipboardList,
  Crosshair,
  Dices,
  Eye,
  Globe,
  HeartPulse,
  Library,
  Megaphone,
  Newspaper,
  Rocket,
  Rss,
  Split,
  Sticker,
  Swords,
  Ticket,
  Tv,
  Gauge,
  GripVertical,
  Inbox,
  LayoutDashboard,
  LogOut,
  ScrollText,
  Snowflake,
  Clock,
  Cloud,
  Copy,
  Ear,
  Hand,
  Heart,
  History,
  Image,
  ImagePlus,
  KeyRound,
  Laugh,
  Link2,
  MessageCircleQuestion,
  MessagesSquare,
  Mic,
  Minus,
  MoonStar,
  Music,
  Pencil,
  Plus,
  Puzzle,
  QrCode,
  RefreshCw,
  RotateCcw,
  Save,
  ScanEye,
  Search,
  Server,
  ShieldAlert,
  SlidersHorizontal,
  SmilePlus,
  Sparkles,
  Trash2,
  TriangleAlert,
  Undo2,
  UserCheck,
  UserPlus,
  UserRound,
  Users,
  UsersRound,
  VolumeX,
  Ghost,
  Wallet,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import { api, type ApiResponse } from "./api";
import type { Actions } from "../../server/src/actions";

const FIELDS = actionFields<typeof Actions>();

type Panel = ApiResponse<typeof api, "getPanel">;
type Feature = Panel["features"][number];
type Category = Feature["category"];

const FEATURE_ICONS: Record<string, LucideIcon> = {
  chat: MessagesSquare,
  "private-reply": UserRound,
  "group-banter": Laugh,
  "group-qa": MessageCircleQuestion,
  "text-voice": AudioLines,
  "link-parse": Link2,
  "song-request": Music,
  "voice-sing": Mic,
  meme: Sparkles,
  mood: Heart,
  poke: Hand,
  "image-gen": ImagePlus,
  "send-image": Image,
  "send-voice": AudioWaveform,
  "friend-list": Users,
  "group-list": UsersRound,
  "group-members": UsersRound,
  recall: Undo2,
  mute: VolumeX,
  "friend-request": UserPlus,
  "group-invite": UserCheck,
  history: History,
  "status-check": Activity,
  "auto-login": KeyRound,
  "offline-alert": BellRing,
  "image-understand": ScanEye,
  "voice-understand": Ear,
  "qq-emoji": SmilePlus,
  "long-memory": Brain,
  "recognize-people": UserCheck,
  "mood-tone": Heart,
  "meme-gen": Laugh,
  "sleep-reminder": MoonStar,
  "wake-up": AlarmClock,
  "group-feedback-daily": ClipboardList,
};

const CATEGORY_STYLE: Record<Category, string> = {
  聊天: "bg-sky-100 text-sky-800",
  娱乐: "bg-blue-100 text-blue-800",
  创作: "bg-cyan-100 text-cyan-800",
  工具: "bg-indigo-100 text-indigo-800",
  管理: "bg-slate-200 text-slate-700",
};

const FILTERS = ["全部", "聊天", "娱乐", "创作", "工具", "管理"] as const;
type Filter = (typeof FILTERS)[number];

function CopyExample({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };
  return (
    <button
      type="button"
      onClick={copy}
      aria-label={`复制示例：${label}`}
      className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-full bg-[var(--surface-alt)] px-3 text-xs font-medium text-[var(--accent-dark)] active:opacity-70"
    >
      {copied ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}
      {copied ? "已复制" : "复制"}
    </button>
  );
}

function SectionTitle({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="mb-3 flex items-baseline gap-2">
      <h2 className="shrink-0 whitespace-nowrap text-lg font-bold text-[var(--text)]">{title}</h2>
      {hint ? <span className="text-xs text-[var(--dim)]">{hint}</span> : null}
    </div>
  );
}

type ChatConstraints = Panel["chatConstraints"];
type ConstraintValues = Omit<ChatConstraints, "savedAt">;

function stripSavedAt(c: ChatConstraints): ConstraintValues {
  const { savedAt: _savedAt, ...values } = c;
  return values;
}

function SliderField({
  label,
  desc,
  value,
  min,
  max,
  step = 1,
  unit,
  onChange,
}: {
  label: string;
  desc?: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit: string;
  onChange: (value: number) => void;
}) {
  const clamp = (v: number) => Math.min(max, Math.max(min, Math.round(v)));
  return (
    <div className="py-3.5">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold">{label}</p>
          {desc ? <p className="mt-0.5 text-xs leading-relaxed text-[var(--dim)]">{desc}</p> : null}
        </div>
        <label className="flex shrink-0 items-center gap-1.5">
          <span className="sr-only">{label}数值</span>
          <input
            type="number"
            inputMode="numeric"
            aria-label={`${label}数值`}
            value={value}
            min={min}
            max={max}
            step={step}
            onChange={(e) => {
              const v = Number(e.target.value);
              if (!Number.isNaN(v)) onChange(clamp(v));
            }}
            className="w-[4.5rem] rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2 py-1.5 text-center text-sm font-bold tabular-nums outline-none focus:border-[var(--accent)]"
          />
          <span className="text-xs text-[var(--dim)]">{unit}</span>
        </label>
      </div>
      <div className="mt-2 flex items-center gap-2">
        <button
          type="button"
          aria-label={`${label}减少`}
          onClick={() => onChange(clamp(value - step))}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--surface-alt)] text-[var(--accent-dark)] active:opacity-70"
        >
          <Minus size={16} aria-hidden />
        </button>
        <input
          type="range"
          aria-label={label}
          value={value}
          min={min}
          max={max}
          step={step}
          onChange={(e) => onChange(clamp(Number(e.target.value)))}
          className="min-w-0 flex-1 accent-[var(--accent)]"
        />
        <button
          type="button"
          aria-label={`${label}增加`}
          onClick={() => onChange(clamp(value + step))}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--surface-alt)] text-[var(--accent-dark)] active:opacity-70"
        >
          <Plus size={16} aria-hidden />
        </button>
        <span className="w-16 shrink-0 text-right text-xs tabular-nums text-[var(--dim)]">
          {min}–{max}
        </span>
      </div>
    </div>
  );
}

function ToggleField({
  label,
  desc,
  checked,
  onChange,
}: {
  label: string;
  desc?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center gap-3 py-3.5">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold">{label}</p>
        {desc ? <p className="mt-0.5 text-xs leading-relaxed text-[var(--dim)]">{desc}</p> : null}
      </div>
      <span className={`shrink-0 text-xs font-semibold ${checked ? "text-[var(--accent-dark)]" : "text-[var(--dim)]"}`}>
        {checked ? "开" : "关"}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative h-8 w-14 shrink-0 rounded-full transition-colors ${checked ? "bg-[var(--accent)]" : "bg-[var(--border)]"}`}
      >
        <span
          aria-hidden
          className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${checked ? "left-7" : "left-1"}`}
        />
      </button>
    </div>
  );
}

function ConstraintGroupTitle({ title }: { title: string }) {
  return (
    <h3 className="flex items-center gap-1.5 pt-4 text-sm font-bold text-[var(--accent-dark)] first:pt-1">
      <SlidersHorizontal size={14} aria-hidden />
      {title}
    </h3>
  );
}

function ChatConstraintsModule({ initial }: { initial: ChatConstraints }) {
  const queryClient = useQueryClient();
  const [values, setValues] = useState<ConstraintValues>(() => stripSavedAt(initial));
  const [dirty, setDirty] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [copied, setCopied] = useState(false);

  // 面板数据刷新时，若没有未保存的修改就跟随服务器数值，不覆盖正在调的内容。
  useEffect(() => {
    if (!dirty) setValues(stripSavedAt(initial));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial.savedAt]);

  const update = <K extends keyof ConstraintValues>(key: K, value: ConstraintValues[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
    setFeedback(null);
    setConfirmReset(false);
  };

  const save = useMutation({
    mutationFn: () => api.saveChatConstraints(values),
    onSuccess: (saved) => {
      setValues(stripSavedAt(saved));
      setDirty(false);
      setFeedback({
        ok: true,
        text: `已保存（${new Date(saved.savedAt ?? Date.now()).toLocaleString("zh-CN", { hour12: false })}），刷新不丢。尚未同步，需同步到机器人配置，告诉Muse执行同步。`,
      });
      void queryClient.invalidateQueries({ queryKey: ["panel"] });
    },
    onError: (error) => {
      setFeedback({ ok: false, text: `保存失败：${error.message}，数值还在页面上，点保存重试。` });
    },
  });

  const reset = useMutation({
    mutationFn: () => api.resetChatConstraints({}),
    onSuccess: (saved) => {
      setValues(stripSavedAt(saved));
      setDirty(false);
      setConfirmReset(false);
      setFeedback({ ok: true, text: "已恢复默认数值并保存。尚未同步，需同步到机器人配置，告诉Muse执行同步。" });
      void queryClient.invalidateQueries({ queryKey: ["panel"] });
    },
    onError: (error) => {
      setFeedback({ ok: false, text: `恢复默认失败：${error.message}，点恢复默认重试。` });
    },
  });

  const copySummary = async () => {
    const onOff = (b: boolean) => (b ? "开" : "关");
    const text = [
      "OneBot 聊天约束（请Muse同步到机器人）：",
      `语音/文字二选一频率：语音 ${values.voiceReplyPercent}%、文字 ${100 - values.voiceReplyPercent}%（每条只发一种；例外：工具包等必须发链接的只发文字、不用语音回复，链接解析发预览卡 + 视频，也不计入二选一频率）；主动插嘴冷却 ${values.cooldownMinutes} 分钟/群；每天每群主动上限 ${values.dailyActiveLimit} 次；群聊闲聊回复字数上限 ${values.groupReplyMaxChars} 字（明确提问/工具包/链接解析不受限）；同人同问题只答一次：${onOff(values.samePersonSameQuestionOnce)}；夜间不主动插嘴：${onOff(values.nightQuietEnabled)}（${values.nightStart}–${values.nightEnd}，@和明确提问照回）；@不加延迟：${onOff(values.mentionNoDelay)}；链接解析不加延迟：${onOff(values.linkParseNoDelay)}；防复读：同一关键词 ${values.antiRepeatWindowMinutes} 分钟内触发上限 ${values.antiRepeatTriggerLimit} 次，超了闭嘴 ${values.antiRepeatMuteMinutes} 分钟；最近回复去重 ${values.recentReplyDedupeCount} 条。`,
    ].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setFeedback({ ok: false, text: "复制失败，手动把数值告诉Muse也行。" });
    }
  };

  const busy = save.isPending || reset.isPending;

  return (
    <div className="rounded-3xl bg-[var(--surface)] p-5 shadow-[0_2px_14px_rgba(37,99,235,0.08)]">
      <p className="flex items-start gap-2 rounded-2xl bg-sky-50 p-3.5 text-xs leading-relaxed text-sky-900">
        <ShieldAlert size={15} className="mt-0.5 shrink-0" aria-hidden />
        <span>
          <span className="font-bold">保存后需同步到机器人配置才生效（尚未同步）。</span>
          控制面本身不直接控制 QQ 机器人，点「保存」先把数值记在面板里，刷新不丢；保存后需同步到机器人配置才生效（尚未同步），同步要Muse动手。
        </span>
      </p>
      <p className="mt-3 text-xs text-[var(--dim)]" aria-live="polite">
        {dirty
          ? "有未保存的修改，点下方「保存」后刷新不丢。"
          : initial.savedAt
            ? `上次保存：${new Date(initial.savedAt).toLocaleString("zh-CN", { hour12: false })}`
            : "当前是默认数值，还没有手动保存过。"}
      </p>

      <ConstraintGroupTitle title="语音 / 文字二选一频率" />
      <p className="mt-1 text-xs leading-relaxed text-[var(--dim)]">
        每条回复只发语音或文字一种，不再双发。现行语音 20%，就是大约每 10 条普通回复里 2 条语音、8 条文字；拖动滑杆可改比例，拉到 0% 全文字，拉到 100% 全语音。例外：工具包、链接解析等必须发链接的只发文字，不用语音回复，就算全语音也发文字。
      </p>
      <div className="mt-3" aria-hidden>
        <div className="flex h-4 overflow-hidden rounded-full bg-[var(--surface-alt)]">
          <div
            className="h-full bg-[var(--accent)] transition-all"
            style={{ width: `${values.voiceReplyPercent}%` }}
          />
        </div>
        <div className="mt-1.5 flex items-center justify-between text-xs font-semibold tabular-nums">
          <span className="text-[var(--accent-dark)]">语音 {values.voiceReplyPercent}%</span>
          <span className="text-[var(--dim)]">文字 {100 - values.voiceReplyPercent}%</span>
        </div>
      </div>
      <div className="divide-y divide-[var(--border)]">
        <SliderField
          label="语音回复占比"
          desc="剩下的就是文字占比，两者相加 100%。数字框里可以直接输入精确百分比。工具包、链接解析等发链接的不受此频率影响，只发文字。"
          value={values.voiceReplyPercent}
          min={0}
          max={100}
          step={5}
          unit="%"
          onChange={(v) => update("voiceReplyPercent", v)}
        />
      </div>
      <div className="flex flex-wrap gap-2 pb-1" role="group" aria-label="语音文字频率快捷档位">
        {[
          { label: "全文字", value: 0 },
          { label: "语音 20%（现行）", value: 20 },
          { label: "语音 30%", value: 30 },
          { label: "五五开", value: 50 },
          { label: "语音 70%", value: 70 },
          { label: "全语音", value: 100 },
        ].map((preset) => (
          <button
            key={preset.label}
            type="button"
            aria-pressed={values.voiceReplyPercent === preset.value}
            onClick={() => update("voiceReplyPercent", preset.value)}
            className={
              values.voiceReplyPercent === preset.value
                ? "rounded-full bg-[var(--accent)] px-3.5 py-1.5 text-sm font-semibold text-[var(--on-accent)]"
                : "rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-1.5 text-sm text-[var(--dim)]"
            }
          >
            {preset.label}
          </button>
        ))}
      </div>

      <ConstraintGroupTitle title="主动发言" />
      <div className="divide-y divide-[var(--border)]">
        <SliderField
          label="主动插嘴冷却"
          desc="没人 @ 时主动接话后，同一群至少隔这么久才能再主动插嘴。"
          value={values.cooldownMinutes}
          min={0}
          max={60}
          unit="分钟/群"
          onChange={(v) => update("cooldownMinutes", v)}
        />
        <SliderField
          label="每天每群主动上限"
          desc="每个群每天主动插嘴的次数上限，@ 和明确提问不算在内。"
          value={values.dailyActiveLimit}
          min={0}
          max={50}
          unit="次"
          onChange={(v) => update("dailyActiveLimit", v)}
        />
        <ToggleField
          label="同人同问题只答一次"
          desc="同一个人重复问同一个问题，不再重复回答，防刷屏。"
          checked={values.samePersonSameQuestionOnce}
          onChange={(v) => update("samePersonSameQuestionOnce", v)}
        />
      </div>

      <ConstraintGroupTitle title="回复长度与去重" />
      <div className="divide-y divide-[var(--border)]">
        <SliderField
          label="群聊闲聊回复字数上限"
          desc="只管群聊闲聊的短回复；明确提问、工具包、链接解析不受限。"
          value={values.groupReplyMaxChars}
          min={30}
          max={500}
          step={10}
          unit="字"
          onChange={(v) => update("groupReplyMaxChars", v)}
        />
        <SliderField
          label="最近回复去重条数"
          desc="发之前和最近这么多条回复比对，太像就换说法，不复读自己。"
          value={values.recentReplyDedupeCount}
          min={0}
          max={20}
          unit="条"
          onChange={(v) => update("recentReplyDedupeCount", v)}
        />
      </div>

      <ConstraintGroupTitle title="夜间与延迟" />
      <div className="divide-y divide-[var(--border)]">
        <div>
          <ToggleField
            label="夜间不主动插嘴"
            desc="夜间时段不主动接话；@ 和明确提问照回，不受影响。"
            checked={values.nightQuietEnabled}
            onChange={(v) => update("nightQuietEnabled", v)}
          />
          <div className="flex flex-wrap items-center gap-3 pb-3.5">
            <label className="flex items-center gap-2 text-sm">
              <span className="text-[var(--dim)]">开始</span>
              <input
                type="time"
                aria-label="夜间不主动插嘴开始时间"
                value={values.nightStart}
                disabled={!values.nightQuietEnabled}
                onChange={(e) => {
                  if (e.target.value) update("nightStart", e.target.value);
                }}
                className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-sm font-bold tabular-nums outline-none focus:border-[var(--accent)] disabled:opacity-40"
              />
            </label>
            <label className="flex items-center gap-2 text-sm">
              <span className="text-[var(--dim)]">结束</span>
              <input
                type="time"
                aria-label="夜间不主动插嘴结束时间"
                value={values.nightEnd}
                disabled={!values.nightQuietEnabled}
                onChange={(e) => {
                  if (e.target.value) update("nightEnd", e.target.value);
                }}
                className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-sm font-bold tabular-nums outline-none focus:border-[var(--accent)] disabled:opacity-40"
              />
            </label>
          </div>
        </div>
        <ToggleField
          label="@ 不加延迟"
          desc="群里 @ OneBot 立刻回，不故意等几秒装真人。"
          checked={values.mentionNoDelay}
          onChange={(v) => update("mentionNoDelay", v)}
        />
        <ToggleField
          label="链接解析不加延迟"
          desc="有人发抖音、B站解析链接先回一句「正在解析中，请稍等」，再解析出预览卡 + 视频直发，不用点直链。"
          checked={values.linkParseNoDelay}
          onChange={(v) => update("linkParseNoDelay", v)}
        />
      </div>

      <ConstraintGroupTitle title="防复读" />
      <p className="mt-1 text-xs leading-relaxed text-[var(--dim)]">
        同一关键词在窗口内触发超过上限，就闭嘴一段时间，防止被刷成复读机。
      </p>
      <div className="divide-y divide-[var(--border)]">
        <SliderField
          label="同一关键词触发窗口"
          value={values.antiRepeatWindowMinutes}
          min={1}
          max={60}
          unit="分钟"
          onChange={(v) => update("antiRepeatWindowMinutes", v)}
        />
        <SliderField
          label="窗口内触发上限"
          value={values.antiRepeatTriggerLimit}
          min={1}
          max={50}
          unit="次"
          onChange={(v) => update("antiRepeatTriggerLimit", v)}
        />
        <SliderField
          label="超限闭嘴时长"
          value={values.antiRepeatMuteMinutes}
          min={0}
          max={120}
          unit="分钟"
          onChange={(v) => update("antiRepeatMuteMinutes", v)}
        />
      </div>

      {feedback ? (
        <p
          aria-live="polite"
          className={`mt-4 flex items-start gap-2 rounded-2xl p-3.5 text-sm leading-relaxed ${
            feedback.ok ? "bg-emerald-50 text-emerald-900" : "bg-red-50 text-red-900"
          }`}
        >
          {feedback.ok ? (
            <Check size={16} className="mt-0.5 shrink-0" aria-hidden />
          ) : (
            <TriangleAlert size={16} className="mt-0.5 shrink-0" aria-hidden />
          )}
          <span>{feedback.text}</span>
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => save.mutate()}
          disabled={!dirty || busy}
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-[var(--accent)] px-5 text-sm font-bold text-[var(--on-accent)] active:opacity-80 disabled:opacity-40 sm:flex-none"
        >
          <Save size={16} aria-hidden />
          {save.isPending ? "保存中…" : "保存"}
        </button>
        {confirmReset ? (
          <>
            <button
              type="button"
              onClick={() => reset.mutate()}
              disabled={busy}
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-red-500 px-4 text-sm font-bold text-white active:opacity-80 disabled:opacity-40"
            >
              <RotateCcw size={16} aria-hidden />
              {reset.isPending ? "恢复中…" : "确认恢复默认"}
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              disabled={busy}
              className="inline-flex min-h-11 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 text-sm font-medium text-[var(--dim)] active:opacity-70 disabled:opacity-40"
            >
              取消
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            disabled={busy}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 text-sm font-medium text-[var(--dim)] active:opacity-70 disabled:opacity-40"
          >
            <RotateCcw size={16} aria-hidden />
            恢复默认
          </button>
        )}
        <button
          type="button"
          onClick={copySummary}
          className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-[var(--surface-alt)] px-4 text-sm font-medium text-[var(--accent-dark)] active:opacity-70"
        >
          {copied ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />}
          {copied ? "已复制" : "复制当前设置"}
        </button>
      </div>
      <p className="mt-2.5 text-xs leading-relaxed text-[var(--dim)]">
        默认值：文字 80% / 语音 20%、冷却 5 分钟/群、每天每群主动上限 15 次、闲聊回复上限 120 字、夜间 00:00–07:00 不主动、防复读 5 分钟窗口 / 5 次上限 / 闭嘴 10 分钟、最近回复去重 6 条。
      </p>
    </div>
  );
}

type GroupFeedback = Panel["groupFeedback"];

const GROUP_FEEDBACK_CATEGORY_ICONS: Record<string, LucideIcon> = {
  rhythm: Clock,
  scope: UsersRound,
  dedupe: BellRing,
  answer: MessagesSquare,
  recorded: Check,
  howto: MessageCircleQuestion,
};

const FEEDBACK_STATUS_STYLE: Record<string, string> = {
  待汇总: "bg-sky-100 text-sky-800",
  已知状态: "bg-slate-200 text-slate-700",
  待补充: "bg-amber-100 text-amber-800",
  已汇总: "bg-emerald-100 text-emerald-800",
  已解决: "bg-emerald-500 text-white",
};

type FeedbackEntry = GroupFeedback["entries"][number];
type FeedbackStatus = FeedbackEntry["status"];

const FEEDBACK_STATUSES: FeedbackStatus[] = [
  "待汇总",
  "已知状态",
  "待补充",
  "已汇总",
  "已解决",
];

interface FeedbackFormValues {
  date: string;
  issue: string;
  reporter: string;
  reportedTime: string;
  status: FeedbackStatus;
  solution: string;
  note: string;
}

function todayLocal(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function nowTimeLocal(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

/** 问题库最近一次更新时间：今天只显示时刻，往年带年份。 */
function formatLastUpdated(ts: number): string {
  const d = new Date(ts);
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  const time = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  if (d.toDateString() === now.toDateString()) return `今天 ${time}`;
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (d.toDateString() === yesterday.toDateString()) return `昨天 ${time}`;
  const date = `${d.getMonth() + 1}月${d.getDate()}日`;
  return d.getFullYear() === now.getFullYear()
    ? `${date} ${time}`
    : `${d.getFullYear()}年${date} ${time}`;
}

const feedbackInputClass =
  "w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-base outline-none placeholder:text-[var(--dim)] focus:border-[var(--accent)]";

/** 手动新增 / 编辑反馈记录的表单，字段与服务端 schema 一致。 */
function FeedbackEntryForm({
  initial,
  submitLabel,
  pending,
  onSubmit,
  onCancel,
}: {
  initial: FeedbackFormValues;
  submitLabel: string;
  pending: boolean;
  onSubmit: (values: FeedbackFormValues) => void;
  onCancel: () => void;
}) {
  const [values, setValues] = useState<FeedbackFormValues>(initial);
  const [errors, setErrors] = useState<Partial<Record<keyof FeedbackFormValues, string>>>({});

  const update = <K extends keyof FeedbackFormValues>(
    key: K,
    value: FeedbackFormValues[K],
  ) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const submit = () => {
    const next: typeof errors = {};
    if (!values.date) next.date = "选一下日期";
    if (!values.issue.trim()) next.issue = "问题内容不能为空";
    if (!values.reporter.trim()) next.reporter = "提出者不能为空";
    if (!values.reportedTime.trim()) next.reportedTime = "时间不能为空，比如 17:48";
    if (values.status === "已解决" && !values.solution.trim())
      next.solution = "选了「已解决」就要写清解决办法（管理员 怎么解答的）";
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    onSubmit({
      date: values.date,
      issue: values.issue.trim(),
      reporter: values.reporter.trim(),
      reportedTime: values.reportedTime.trim(),
      status: values.status,
      solution: values.solution.trim(),
      note: values.note.trim(),
    });
  };

  const fieldError = (key: keyof FeedbackFormValues) =>
    errors[key] ? (
      <span className="mt-1 block text-xs font-medium text-red-600">{errors[key]}</span>
    ) : null;

  return (
    <div className="space-y-3.5">
      <label className="block">
        <span className="mb-1.5 block text-sm font-bold">问题内容</span>
        <textarea
          {...FIELDS.createFeedbackEntry.issue}
          value={values.issue}
          onChange={(e) => update("issue", e.target.value)}
          placeholder="比如：发布评论发不出去"
          aria-label="问题内容"
          rows={2}
          className={`${feedbackInputClass} resize-y leading-relaxed`}
        />
        {fieldError("issue")}
      </label>

      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="mb-1.5 block text-sm font-bold">提出者</span>
          <input
            {...FIELDS.createFeedbackEntry.reporter}
            type="text"
            value={values.reporter}
            onChange={(e) => update("reporter", e.target.value)}
            placeholder="群昵称"
            aria-label="提出者"
            className={feedbackInputClass}
          />
          {fieldError("reporter")}
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-bold">状态</span>
          <select
            value={values.status}
            onChange={(e) => update("status", e.target.value as FeedbackStatus)}
            aria-label="状态"
            className={feedbackInputClass}
          >
            {FEEDBACK_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-bold">日期</span>
          <input
            {...FIELDS.createFeedbackEntry.date}
            type="date"
            value={values.date}
            onChange={(e) => update("date", e.target.value)}
            aria-label="日期"
            className={`${feedbackInputClass} tabular-nums`}
          />
          {fieldError("date")}
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-bold">时间</span>
          <input
            {...FIELDS.createFeedbackEntry.reportedTime}
            type="text"
            value={values.reportedTime}
            onChange={(e) => update("reportedTime", e.target.value)}
            placeholder="17:48 或 16:01-16:03"
            aria-label="时间"
            className={`${feedbackInputClass} tabular-nums`}
          />
          {fieldError("reportedTime")}
        </label>
      </div>

      <label className="block">
        <span className="mb-1.5 block text-sm font-bold">
          解决办法
          <span className="ml-1.5 text-xs font-medium text-[var(--dim)]">
            {values.status === "已解决"
              ? "必填，写清 管理员 怎么解答的"
              : "管理员 解答后填，状态改「已解决」"}
          </span>
        </span>
        <textarea
          {...FIELDS.createFeedbackEntry.solution}
          value={values.solution}
          onChange={(e) => update("solution", e.target.value)}
          placeholder="比如：管理员 解答：去侧栏「测试」页重新登录后恢复。后面有人遇到同样问题就照这个答"
          aria-label="解决办法"
          rows={2}
          className={`${feedbackInputClass} resize-y leading-relaxed`}
        />
        {fieldError("solution")}
      </label>

      <label className="block">
        <span className="mb-1.5 block text-sm font-bold">
          备注<span className="ml-1.5 text-xs font-medium text-[var(--dim)]">可不填</span>
        </span>
        <textarea
          {...FIELDS.createFeedbackEntry.note}
          value={values.note}
          onChange={(e) => update("note", e.target.value)}
          placeholder="补充说明，比如谁确认过、合并了哪几条"
          aria-label="备注"
          rows={2}
          className={`${feedbackInputClass} resize-y leading-relaxed`}
        />
      </label>

      <div className="flex gap-2 pt-0.5">
        <button
          type="button"
          onClick={submit}
          disabled={pending}
          className="inline-flex min-h-12 flex-1 items-center justify-center gap-1.5 rounded-full bg-[var(--accent)] px-5 text-base font-bold text-[var(--on-accent)] active:opacity-80 disabled:opacity-40"
        >
          <Save size={17} aria-hidden />
          {pending ? "保存中…" : submitLabel}
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={pending}
          className="inline-flex min-h-12 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] px-5 text-base font-medium text-[var(--dim)] active:opacity-70 disabled:opacity-40"
        >
          取消
        </button>
      </div>
    </div>
  );
}

/** 群反馈每日汇总：单独的分类内容模块，点进来按分类查看。 */
function GroupFeedbackModule({
  data,
  onBack,
}: {
  data: GroupFeedback;
  onBack: () => void;
}) {
  const queryClient = useQueryClient();
  const [category, setCategory] = useState<string>("全部");
  const [entryDate, setEntryDate] = useState<string>("全部日期");
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [manageFeedback, setManageFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  // 立即采集：点按钮派Muse进 示例反馈群看新反馈，采集中轮询任务状态，
  // 完成后自动刷新列表；新条目由后台任务写回，不在这里编造。
  const [collectPhase, setCollectPhase] = useState<
    "idle" | "starting" | "running" | "done" | "failed"
  >("idle");
  const [collectTaskId, setCollectTaskId] = useState<string | null>(null);
  const [collectBaseline, setCollectBaseline] = useState(0);
  const [collectStartedAt, setCollectStartedAt] = useState(0);
  const [collectMessage, setCollectMessage] = useState<string | null>(null);

  // 筛选的日期被删空后回到全部日期，免得对着空列表发愣。
  useEffect(() => {
    if (
      entryDate !== "全部日期" &&
      !data.entries.some((e) => e.date === entryDate)
    ) {
      setEntryDate("全部日期");
    }
  }, [data.entries, entryDate]);

  const refreshPanel = () =>
    void queryClient.invalidateQueries({ queryKey: ["panel"] });

  const createEntry = useMutation({
    mutationFn: (values: FeedbackFormValues) =>
      api.createFeedbackEntry({
        ...values,
        solution: values.solution || undefined,
        note: values.note || undefined,
      }),
    onSuccess: (result) => {
      setAdding(false);
      setEntryDate(result.entry.date);
      setManageFeedback({
        ok: true,
        text: `已新增一条记录，现在共 ${result.total} 条，已切到 ${result.entry.date} 查看。`,
      });
      refreshPanel();
    },
    onError: (error) => {
      setManageFeedback({
        ok: false,
        text: `新增失败：${error.message}填的内容还在，改好再点保存。`,
      });
    },
  });

  const updateEntry = useMutation({
    mutationFn: (args: { id: number; values: FeedbackFormValues }) =>
      api.updateFeedbackEntry({
        id: args.id,
        ...args.values,
        solution: args.values.solution || undefined,
        note: args.values.note || undefined,
      }),
    onSuccess: (result) => {
      setEditingId(null);
      setEntryDate(result.entry.date);
      setManageFeedback({
        ok: true,
        text: `已保存修改，现在共 ${result.total} 条。`,
      });
      refreshPanel();
    },
    onError: (error) => {
      setManageFeedback({
        ok: false,
        text: `保存失败：${error.message}改的内容还在，调整后再点保存。`,
      });
    },
  });

  const deleteEntry = useMutation({
    mutationFn: (id: number) => api.deleteFeedbackEntry({ id }),
    onSuccess: (result) => {
      setDeletingId(null);
      setManageFeedback({
        ok: true,
        text: `已删除这条记录，现在共 ${result.total} 条。`,
      });
      refreshPanel();
    },
    onError: (error) => {
      setDeletingId(null);
      setManageFeedback({ ok: false, text: `删除失败：${error.message}` });
    },
  });

  const collectNow = useMutation({
    mutationFn: () => api.collectFeedbackNow({}),
    onMutate: () => {
      setCollectPhase("starting");
      setCollectMessage(null);
      setCollectBaseline(data.entries.length);
    },
    onSuccess: (result) => {
      setCollectTaskId(result.taskId);
      setCollectStartedAt(Date.now());
      setCollectPhase(result.taskId ? "running" : "done");
      setCollectMessage(
        "已派Muse去 示例反馈群看最近有没有新问题反馈。采集中，记下的新条目会自动出现在这里。",
      );
    },
    onError: (error) => {
      setCollectPhase("failed");
      setCollectMessage(`立即采集没启动起来：${error.message}`);
    },
  });

  const collectBusy = collectPhase === "starting" || collectPhase === "running";

  useEffect(() => {
    if (collectPhase !== "running" || !collectTaskId) return;
    let cancelled = false;
    const timer = window.setInterval(() => {
      void (async () => {
        if (Date.now() - collectStartedAt > 10 * 60 * 1000) {
          window.clearInterval(timer);
          if (!cancelled) {
            setCollectPhase("idle");
            setCollectMessage(
              "这次采集等得有点久，先不等了。Muse记下新反馈后会自动出现在这里，稍后回来看看；也可以再点一次「立即采集」，已记录的不会重复记。",
            );
            refreshPanel();
          }
          return;
        }
        try {
          const result = await api.getCollectFeedbackStatus({
            taskId: collectTaskId,
          });
          if (cancelled) return;
          if (result.status === "completed") {
            window.clearInterval(timer);
            await queryClient.invalidateQueries({ queryKey: ["panel"] });
            if (cancelled) return;
            const fresh = queryClient.getQueryData<Panel>(["panel"]);
            const total = fresh?.groupFeedback.entries.length;
            const added =
              total !== undefined ? Math.max(0, total - collectBaseline) : null;
            setCollectPhase("done");
            setCollectMessage(
              added !== null && added > 0
                ? `采集完成，新记了 ${added} 条反馈，已在下方列表里。`
                : "采集完成，群里暂时没有新问题反馈，列表没有新增。",
            );
          } else if (result.status === "failed" || result.status === "not_found") {
            window.clearInterval(timer);
            setCollectPhase("failed");
            setCollectMessage(
              "这次采集没完成，点「立即采集」再试一次；已记录的不会重复记。",
            );
            refreshPanel();
          }
        } catch {
          // 轮询失败先不打断，下一轮再查；超时逻辑会兜底。
        }
      })();
    }, 8000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [collectPhase, collectTaskId, collectStartedAt, collectBaseline]);

  const manageBusy =
    createEntry.isPending || updateEntry.isPending || deleteEntry.isPending;
  const visible =
    category === "全部"
      ? data.categories
      : data.categories.filter((c) => c.id === category);

  const entryDates = useMemo(() => {
    const counts = new Map<string, number>();
    for (const e of data.entries) counts.set(e.date, (counts.get(e.date) ?? 0) + 1);
    return [...counts.entries()].map(([date, count]) => ({ date, count }));
  }, [data.entries]);

  const visibleEntries =
    entryDate === "全部日期"
      ? data.entries
      : data.entries.filter((e) => e.date === entryDate);

  const entryGroups = useMemo(() => {
    const groups: { date: string; sources: string[]; items: typeof visibleEntries }[] =
      [];
    for (const e of visibleEntries) {
      let group = groups.find((g) => g.date === e.date);
      if (!group) {
        group = { date: e.date, sources: [], items: [] };
        groups.push(group);
      }
      group.items.push(e);
      if (e.source && !group.sources.includes(e.source)) group.sources.push(e.source);
    }
    return groups;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entryDate, data.entries]);

  return (
    <div className="text-[var(--text)]">
      <main className="w-full pb-4">
        <section
          aria-label="群反馈每日汇总概览"
          className="mt-4 rounded-3xl bg-[var(--surface)] p-5 shadow-[0_4px_24px_rgba(37,99,235,0.12)]"
        >
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--surface-alt)]">
              <ClipboardList size={22} className="text-[var(--accent-dark)]" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <h1 className="text-xl font-bold leading-tight">{data.title}</h1>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <span className="rounded-full bg-[var(--surface-alt)] px-2.5 py-0.5 text-xs font-semibold text-[var(--accent-dark)]">
                  {data.pushTimeLabel}
                </span>
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                  {data.statusLabel}
                </span>
                <span className="rounded-full bg-[var(--surface-alt)] px-2.5 py-0.5 text-xs font-semibold text-[var(--accent-dark)]">
                  {data.groupLabel}
                </span>
              </div>
            </div>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-[var(--dim)]">{data.summary}</p>

          <div className="mt-4 rounded-2xl bg-[var(--bg)] p-4">
            <h2 className="flex items-center gap-2 text-sm font-bold">
              <Clock size={16} className="text-[var(--accent-dark)]" aria-hidden />
              {data.collectAnswer.question}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--dim)]">
              {data.collectAnswer.answer}
            </p>
          </div>
        </section>

        <section
          aria-label="手动管理记录"
          className="mt-6 rounded-3xl border-2 border-[var(--accent)] bg-[var(--surface)] p-5 shadow-[0_4px_24px_rgba(37,99,235,0.14)]"
        >
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent)]">
              <Pencil size={20} className="text-[var(--on-accent)]" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-bold leading-tight">手动管理记录</h2>
              <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
                自己增删改 示例问题库：点下方新增一条，或在每条记录旁点「编辑」「删除」。管理员 解答过的问题把状态改「已解决」并写清解决办法，后面有人遇到同样问题就照着答；管理员 只说明状态的记「已知状态」。保存后立即出现在下方列表。
              </p>
            </div>
          </div>

          {manageFeedback ? (
            <p
              aria-live="polite"
              className={`mt-4 flex items-start gap-2 rounded-2xl p-3.5 text-sm leading-relaxed ${
                manageFeedback.ok
                  ? "bg-emerald-50 text-emerald-900"
                  : "bg-red-50 text-red-900"
              }`}
            >
              {manageFeedback.ok ? (
                <Check size={16} className="mt-0.5 shrink-0" aria-hidden />
              ) : (
                <TriangleAlert size={16} className="mt-0.5 shrink-0" aria-hidden />
              )}
              <span>{manageFeedback.text}</span>
            </p>
          ) : null}

          {adding ? (
            <div className="mt-4">
              <h3 className="mb-3 text-base font-bold">新增一条记录</h3>
              <FeedbackEntryForm
                initial={{
                  date: todayLocal(),
                  issue: "",
                  reporter: "",
                  reportedTime: nowTimeLocal(),
                  status: "待汇总",
                  solution: "",
                  note: "",
                }}
                submitLabel="保存新增"
                pending={createEntry.isPending}
                onSubmit={(values) => createEntry.mutate(values)}
                onCancel={() => setAdding(false)}
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setAdding(true);
                setEditingId(null);
                setDeletingId(null);
                setManageFeedback(null);
              }}
              disabled={manageBusy}
              className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-1.5 rounded-full bg-[var(--accent)] px-5 text-base font-bold text-[var(--on-accent)] active:opacity-80 disabled:opacity-40"
            >
              <Plus size={18} aria-hidden />
              新增一条记录
            </button>
          )}
        </section>

        <section aria-label="已收集反馈" className="mt-6">
          <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2">
            <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <h2 className="flex items-center gap-1.5 text-lg font-bold">
                <ClipboardList size={18} className="text-[var(--accent-dark)]" aria-hidden />
                已收集反馈
              </h2>
              <span className="text-xs text-[var(--dim)]">
                共 {data.entries.length} 条 · 已解决{" "}
                {data.entries.filter((e) => e.status === "已解决").length} 条 ·
                按日期查看
              </span>
            </div>
            <div className="ml-auto flex shrink-0 items-center gap-2.5">
              <span
                className="text-right leading-tight"
                title={
                  data.lastUpdatedAt
                    ? `最近一次更新：${new Date(data.lastUpdatedAt).toLocaleString("zh-CN", { hour12: false })}`
                    : undefined
                }
              >
                <span className="block text-[11px] text-[var(--dim)]">
                  最近更新
                </span>
                <span className="block text-xs font-semibold tabular-nums">
                  {data.lastUpdatedAt
                    ? formatLastUpdated(data.lastUpdatedAt)
                    : "暂无记录"}
                </span>
              </span>
              <button
              type="button"
              onClick={() => collectNow.mutate()}
              disabled={collectBusy}
              aria-label="立即采集 示例反馈群的新反馈"
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-full bg-[var(--accent)] px-4 text-sm font-bold text-[var(--on-accent)] shadow-[0_2px_12px_rgba(37,99,235,0.25)] active:opacity-80 disabled:opacity-60"
            >
              <RefreshCw
                size={16}
                aria-hidden
                className={collectBusy ? "motion-safe:animate-spin" : undefined}
              />
                {collectPhase === "starting"
                  ? "启动中…"
                  : collectPhase === "running"
                    ? "采集中…"
                    : "立即采集"}
              </button>
            </div>
          </div>

          {collectMessage ? (
            <p
              aria-live="polite"
              className={`mb-3 flex items-start gap-2 rounded-2xl p-3.5 text-sm leading-relaxed ${
                collectPhase === "failed"
                  ? "bg-red-50 text-red-900"
                  : collectPhase === "done"
                    ? "bg-emerald-50 text-emerald-900"
                    : "bg-[var(--surface)] text-[var(--dim)] shadow-[0_2px_14px_rgba(37,99,235,0.08)]"
              }`}
            >
              {collectPhase === "failed" ? (
                <TriangleAlert size={16} className="mt-0.5 shrink-0" aria-hidden />
              ) : collectPhase === "done" ? (
                <Check size={16} className="mt-0.5 shrink-0" aria-hidden />
              ) : (
                <RefreshCw
                  size={16}
                  className="mt-0.5 shrink-0 motion-safe:animate-spin"
                  aria-hidden
                />
              )}
              <span>{collectMessage}</span>
            </p>
          ) : null}

          {data.entries.length === 0 ? (
            <p className="rounded-3xl bg-[var(--surface)] px-4 py-8 text-center text-sm text-[var(--dim)] shadow-[0_2px_14px_rgba(37,99,235,0.08)]">
              还没有收集到反馈条目。点右上角「立即采集」让Muse马上去群里看，或等每天 08:00 自动收集；也可以点上方「新增一条记录」手动添加。
            </p>
          ) : (
            <>
              <div
                className="flex flex-wrap gap-2"
                role="group"
                aria-label="按日期查看已收集反馈"
              >
                {[
                  { date: "全部日期", count: data.entries.length },
                  ...entryDates,
                ].map((d) => (
                  <button
                    key={d.date}
                    type="button"
                    onClick={() => setEntryDate(d.date)}
                    aria-pressed={entryDate === d.date}
                    className={
                      entryDate === d.date
                        ? "rounded-full bg-[var(--accent)] px-4 py-1.5 text-sm font-semibold tabular-nums text-[var(--on-accent)]"
                        : "rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-1.5 text-sm tabular-nums text-[var(--dim)]"
                    }
                  >
                    {d.date}（{d.count}）
                  </button>
                ))}
              </div>

              {entryGroups.map((group) => (
                <div key={group.date} className="mt-4">
                  <h3 className="text-sm font-bold tabular-nums">
                    {group.date}
                    <span className="ml-2 font-medium text-[var(--dim)]">
                      {group.items.length} 条
                    </span>
                  </h3>
                  {group.sources.map((s) => (
                    <p key={s} className="mt-1 text-xs leading-relaxed text-[var(--dim)]">
                      {s}
                    </p>
                  ))}
                  <div className="mt-2 overflow-hidden rounded-3xl bg-[var(--surface)] shadow-[0_2px_14px_rgba(37,99,235,0.08)]">
                    <ol className="divide-y divide-[var(--border)]">
                      {group.items.map((entry, i) => (
                        <li key={entry.id} className="flex gap-3 p-4">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--surface-alt)] text-sm font-bold tabular-nums text-[var(--accent-dark)]">
                            {i + 1}
                          </span>
                          <div className="min-w-0 flex-1">
                            {editingId === entry.id ? (
                              <>
                                <h4 className="mb-3 text-base font-bold">
                                  编辑这条记录
                                </h4>
                                <FeedbackEntryForm
                                  key={entry.id}
                                  initial={{
                                    date: entry.date,
                                    issue: entry.issue,
                                    reporter: entry.reporter,
                                    reportedTime: entry.reportedTime,
                                    status: entry.status,
                                    solution: entry.solution ?? "",
                                    note: entry.note ?? "",
                                  }}
                                  submitLabel="保存修改"
                                  pending={updateEntry.isPending}
                                  onSubmit={(values) =>
                                    updateEntry.mutate({ id: entry.id, values })
                                  }
                                  onCancel={() => setEditingId(null)}
                                />
                              </>
                            ) : (
                              <>
                                <p className="text-base font-bold leading-snug">{entry.issue}</p>
                                {entry.note ? (
                                  <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
                                    {entry.note}
                                  </p>
                                ) : null}
                                {entry.solution ? (
                                  <p className="mt-2 rounded-2xl bg-emerald-50 p-3 text-sm leading-relaxed text-emerald-900">
                                    <span className="font-bold">解决办法：</span>
                                    {entry.solution}
                                  </p>
                                ) : null}
                                <p className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-[var(--dim)]">
                                  <span className="rounded-full bg-[var(--bg)] px-2.5 py-0.5 font-medium text-[var(--text)]">
                                    {entry.reporter}
                                  </span>
                                  <span className="rounded-full bg-[var(--bg)] px-2.5 py-0.5 font-medium tabular-nums text-[var(--text)]">
                                    {entry.date} {entry.reportedTime}
                                  </span>
                                  <span
                                    className={`rounded-full px-2.5 py-0.5 font-semibold ${FEEDBACK_STATUS_STYLE[entry.status] ?? "bg-slate-200 text-slate-700"}`}
                                  >
                                    {entry.status}
                                  </span>
                                </p>
                                {deletingId === entry.id ? (
                                  <div className="mt-3 rounded-2xl bg-red-50 p-3.5">
                                    <p className="text-sm font-bold leading-relaxed text-red-900">
                                      确认删除这条记录？只删这一条，删了不能恢复。
                                    </p>
                                    <div className="mt-2.5 flex gap-2">
                                      <button
                                        type="button"
                                        onClick={() => deleteEntry.mutate(entry.id)}
                                        disabled={deleteEntry.isPending}
                                        aria-label={`确认删除记录：${entry.issue}`}
                                        className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-red-500 px-4 text-sm font-bold text-white active:opacity-80 disabled:opacity-40"
                                      >
                                        <Trash2 size={15} aria-hidden />
                                        {deleteEntry.isPending ? "删除中…" : "确认删除"}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setDeletingId(null)}
                                        disabled={deleteEntry.isPending}
                                        className="inline-flex min-h-11 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 text-sm font-medium text-[var(--dim)] active:opacity-70 disabled:opacity-40"
                                      >
                                        取消
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <div className="mt-3 flex gap-2">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingId(entry.id);
                                        setDeletingId(null);
                                        setAdding(false);
                                        setManageFeedback(null);
                                      }}
                                      disabled={manageBusy}
                                      aria-label={`编辑记录：${entry.issue}`}
                                      className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-[var(--surface-alt)] px-4 text-sm font-semibold text-[var(--accent-dark)] active:opacity-70 disabled:opacity-40"
                                    >
                                      <Pencil size={15} aria-hidden />
                                      编辑
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setDeletingId(entry.id);
                                        setEditingId(null);
                                        setManageFeedback(null);
                                      }}
                                      disabled={manageBusy}
                                      aria-label={`删除记录：${entry.issue}`}
                                      className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-red-50 px-4 text-sm font-semibold text-red-600 active:opacity-70 disabled:opacity-40"
                                    >
                                      <Trash2 size={15} aria-hidden />
                                      删除
                                    </button>
                                  </div>
                                )}
                              </>
                            )}
                          </div>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
              ))}
            </>
          )}
        </section>

        <div
          className="mt-7 flex flex-wrap gap-2"
          role="group"
          aria-label="按分类查看群反馈汇总内容"
        >
          {[{ id: "全部", name: "全部" }, ...data.categories].map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.id)}
              aria-pressed={category === c.id}
              className={
                category === c.id
                  ? "rounded-full bg-[var(--accent)] px-4 py-1.5 text-sm font-semibold text-[var(--on-accent)]"
                  : "rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-1.5 text-sm text-[var(--dim)]"
              }
            >
              {c.name}
            </button>
          ))}
        </div>

        {visible.map((cat) => {
          const Icon = GROUP_FEEDBACK_CATEGORY_ICONS[cat.id] ?? ClipboardList;
          return (
            <section key={cat.id} aria-label={cat.name} className="mt-6">
              <div className="mb-3 flex items-baseline gap-2">
                <h2 className="flex items-center gap-1.5 text-lg font-bold">
                  <Icon size={18} className="text-[var(--accent-dark)]" aria-hidden />
                  {cat.name}
                </h2>
                <span className="text-xs text-[var(--dim)]">{cat.desc}</span>
              </div>
              <div className="overflow-hidden rounded-3xl bg-[var(--surface)] shadow-[0_2px_14px_rgba(37,99,235,0.08)]">
                <ul className="divide-y divide-[var(--border)]">
                  {cat.items.map((item) => (
                    <li key={item.title} className="p-4">
                      <h3 className="text-base font-bold">{item.title}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
                        {item.text}
                      </p>
                      {item.example ? (
                        <div className="mt-2.5 flex items-center gap-2 rounded-2xl bg-[var(--bg)] py-1.5 pl-3.5 pr-1.5">
                          <code className="min-w-0 flex-1 break-all text-sm leading-snug">
                            {item.example}
                          </code>
                          <CopyExample text={item.example} label={item.title} />
                        </div>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          );
        })}

        <button
          type="button"
          onClick={onBack}
          className="mt-8 inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-full bg-[var(--accent)] px-5 text-sm font-bold text-[var(--on-accent)] active:opacity-80"
        >
          <ArrowLeft size={16} aria-hidden />
          返回面板
        </button>
      </main>
    </div>
  );
}

type MemoryModuleData = Panel["memoryModule"];
type MemoryEntry = MemoryModuleData["entries"][number];
type MemoryScope = MemoryEntry["scope"];
type MemoryCategory = MemoryEntry["category"];
type MemoryStatus = MemoryEntry["status"];

const MEMORY_SCOPES: MemoryScope[] = ["主人", "私聊", "群", "群成员", "群规"];
const MEMORY_CATEGORIES: MemoryCategory[] = ["事实", "喜好", "关系", "群规", "事项", "其他"];
const MEMORY_STATUSES: MemoryStatus[] = ["生效中", "已淡忘", "已覆盖"];

const MEMORY_STATUS_STYLE: Record<string, string> = {
  生效中: "bg-emerald-100 text-emerald-800",
  已淡忘: "bg-slate-200 text-slate-700",
  已覆盖: "bg-amber-100 text-amber-800",
};

const MEMORY_CATEGORY_ICONS: Record<string, LucideIcon> = {
  isolation: UsersRound,
  facts: BookOpenText,
  sensitive: ShieldAlert,
  forgetting: History,
  timeliness: Clock,
  howto: MessageCircleQuestion,
};

interface MemoryFormValues {
  scope: MemoryScope;
  target: string;
  category: MemoryCategory;
  content: string;
  evidence: string;
  status: MemoryStatus;
}

function MemoryEntryForm({
  initial,
  submitLabel,
  pending,
  onSubmit,
  onCancel,
}: {
  initial: MemoryFormValues;
  submitLabel: string;
  pending: boolean;
  onSubmit: (values: MemoryFormValues) => void;
  onCancel: () => void;
}) {
  const [values, setValues] = useState<MemoryFormValues>(initial);
  const [errors, setErrors] = useState<Partial<Record<keyof MemoryFormValues, string>>>({});

  const update = <K extends keyof MemoryFormValues>(key: K, value: MemoryFormValues[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const submit = () => {
    const next: typeof errors = {};
    if (!values.target.trim()) next.target = "对象不能为空，比如群名或人名";
    if (!values.content.trim()) next.content = "记忆内容不能为空";
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    onSubmit({
      ...values,
      target: values.target.trim(),
      content: values.content.trim(),
      evidence: values.evidence.trim(),
    });
  };

  const fieldError = (key: keyof MemoryFormValues) =>
    errors[key] ? (
      <span className="mt-1 block text-xs font-medium text-red-600">{errors[key]}</span>
    ) : null;

  return (
    <div className="space-y-3.5">
      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="mb-1.5 block text-sm font-bold">范围</span>
          <select
            value={values.scope}
            onChange={(e) => update("scope", e.target.value as MemoryScope)}
            aria-label="记忆范围"
            className={feedbackInputClass}
          >
            {MEMORY_SCOPES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-bold">对象</span>
          <input
            {...FIELDS.createMemoryEntry.target}
            type="text"
            value={values.target}
            onChange={(e) => update("target", e.target.value)}
            placeholder="群名 / 人名 / 主人"
            aria-label="记忆对象"
            className={feedbackInputClass}
          />
          {fieldError("target")}
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-bold">分类</span>
          <select
            value={values.category}
            onChange={(e) => update("category", e.target.value as MemoryCategory)}
            aria-label="记忆分类"
            className={feedbackInputClass}
          >
            {MEMORY_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-bold">状态</span>
          <select
            value={values.status}
            onChange={(e) => update("status", e.target.value as MemoryStatus)}
            aria-label="记忆状态"
            className={feedbackInputClass}
          >
            {MEMORY_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </label>
      </div>

      <label className="block">
        <span className="mb-1.5 block text-sm font-bold">记忆内容</span>
        <textarea
          {...FIELDS.createMemoryEntry.content}
          value={values.content}
          onChange={(e) => update("content", e.target.value)}
          placeholder="只记事实，比如：这个群周五晚上开黑"
          aria-label="记忆内容"
          rows={2}
          className={`${feedbackInputClass} resize-y leading-relaxed`}
        />
        {fieldError("content")}
      </label>

      <label className="block">
        <span className="mb-1.5 block text-sm font-bold">
          原话依据<span className="ml-1.5 text-xs font-medium text-[var(--dim)]">可不填，尽量带上</span>
        </span>
        <textarea
          {...FIELDS.createMemoryEntry.evidence}
          value={values.evidence}
          onChange={(e) => update("evidence", e.target.value)}
          placeholder="当时原话，比如：「记住，周五晚上开黑」"
          aria-label="原话依据"
          rows={2}
          className={`${feedbackInputClass} resize-y leading-relaxed`}
        />
      </label>

      <p className="flex items-start gap-2 rounded-2xl bg-sky-50 p-3 text-xs leading-relaxed text-sky-900">
        <ShieldAlert size={14} className="mt-0.5 shrink-0" aria-hidden />
        敏感信息不记：密码、身份证、银行卡、验证码等真实值会被拦下，不要填进来。
      </p>

      <div className="flex gap-2 pt-0.5">
        <button
          type="button"
          onClick={submit}
          disabled={pending}
          className="inline-flex min-h-12 flex-1 items-center justify-center gap-1.5 rounded-full bg-[var(--accent)] px-5 text-base font-bold text-[var(--on-accent)] active:opacity-80 disabled:opacity-40"
        >
          <Save size={17} aria-hidden />
          {pending ? "保存中…" : submitLabel}
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={pending}
          className="inline-flex min-h-12 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] px-5 text-base font-medium text-[var(--dim)] active:opacity-70 disabled:opacity-40"
        >
          取消
        </button>
      </div>
    </div>
  );
}

/** 记忆系统：单独的分类内容模块，点进来查看规则并手动管理已记录记忆。 */
function MemoryModule({ data, onBack }: { data: MemoryModuleData; onBack: () => void }) {
  const queryClient = useQueryClient();
  const [category, setCategory] = useState<string>("全部");
  const [scopeFilter, setScopeFilter] = useState<string>("全部范围");
  const [keyword, setKeyword] = useState("");
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const refreshPanel = () => void queryClient.invalidateQueries({ queryKey: ["panel"] });

  const createEntry = useMutation({
    mutationFn: (values: MemoryFormValues) =>
      api.createMemoryEntry({ ...values, evidence: values.evidence || undefined }),
    onSuccess: (result) => {
      setAdding(false);
      setScopeFilter(result.entry.scope);
      setFeedback({
        ok: true,
        text: `已新增一条记忆，现在共 ${result.total} 条。尚未同步，需同步到机器人配置，告诉Muse执行同步。`,
      });
      refreshPanel();
    },
    onError: (error) => {
      setFeedback({ ok: false, text: `新增失败：${error.message}填的内容还在，改好再点保存。` });
    },
  });

  const updateEntry = useMutation({
    mutationFn: (args: { id: number; values: MemoryFormValues }) =>
      api.updateMemoryEntry({
        id: args.id,
        ...args.values,
        evidence: args.values.evidence || undefined,
      }),
    onSuccess: (result) => {
      setEditingId(null);
      setFeedback({
        ok: true,
        text: `已保存修改，现在共 ${result.total} 条。尚未同步，需同步到机器人配置，告诉Muse执行同步。`,
      });
      refreshPanel();
    },
    onError: (error) => {
      setFeedback({ ok: false, text: `保存失败：${error.message}改的内容还在，调整后再点保存。` });
    },
  });

  const deleteEntry = useMutation({
    mutationFn: (id: number) => api.deleteMemoryEntry({ id }),
    onSuccess: (result) => {
      setDeletingId(null);
      setFeedback({
        ok: true,
        text: `已删除这条记忆，现在共 ${result.total} 条。尚未同步，需同步到机器人配置，告诉Muse执行同步。`,
      });
      refreshPanel();
    },
    onError: (error) => {
      setDeletingId(null);
      setFeedback({ ok: false, text: `删除失败：${error.message}` });
    },
  });

  const manageBusy = createEntry.isPending || updateEntry.isPending || deleteEntry.isPending;
  const visibleCats =
    category === "全部" ? data.categories : data.categories.filter((c) => c.id === category);
  const activeCount = data.entries.filter((e) => e.status === "生效中").length;

  const visibleEntries = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    return data.entries.filter((e) => {
      if (scopeFilter !== "全部范围" && e.scope !== scopeFilter) return false;
      if (!kw) return true;
      return `${e.scope} ${e.target} ${e.category} ${e.content} ${e.evidence ?? ""} ${e.status}`
        .toLowerCase()
        .includes(kw);
    });
  }, [data.entries, scopeFilter, keyword]);

  return (
    <div className="text-[var(--text)]">
      <main className="w-full pb-4">
        <section
          aria-label="记忆系统概览"
          className="mt-4 rounded-3xl bg-[var(--surface)] p-5 shadow-[0_4px_24px_rgba(37,99,235,0.12)]"
        >
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--surface-alt)]">
              <Brain size={22} className="text-[var(--accent-dark)]" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <h1 className="text-xl font-bold leading-tight">{data.title}</h1>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                  {data.statusLabel}
                </span>
                <span className="rounded-full bg-[var(--surface-alt)] px-2.5 py-0.5 text-xs font-semibold text-[var(--accent-dark)]">
                  {data.scopeLabel}
                </span>
                <span className="rounded-full bg-[var(--surface-alt)] px-2.5 py-0.5 text-xs font-semibold tabular-nums text-[var(--accent-dark)]">
                  已记录 {data.entries.length} 条 · 生效中 {activeCount} 条
                </span>
              </div>
            </div>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-[var(--dim)]">{data.summary}</p>

          <div className="mt-4 rounded-2xl bg-[var(--bg)] p-4">
            <h2 className="flex items-center gap-2 text-sm font-bold">
              <Clock size={16} className="text-[var(--accent-dark)]" aria-hidden />
              {data.hardRule.question}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--dim)]">{data.hardRule.answer}</p>
          </div>

          <div className="mt-4">
            <h2 className="text-sm font-bold">规则借鉴来源</h2>
            <ul className="mt-2 space-y-2">
              {data.sources.map((src) => (
                <li key={src.name} className="rounded-2xl bg-[var(--bg)] p-3.5">
                  {src.url ? (
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--accent-dark)] underline-offset-2 active:opacity-70"
                    >
                      <Link2 size={14} aria-hidden />
                      {src.name}
                    </a>
                  ) : (
                    <p className="text-sm font-bold">{src.name}</p>
                  )}
                  <p className="mt-1 text-xs leading-relaxed text-[var(--dim)]">{src.note}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section
          aria-label="手动管理记忆"
          className="mt-6 rounded-3xl border-2 border-[var(--accent)] bg-[var(--surface)] p-5 shadow-[0_4px_24px_rgba(37,99,235,0.14)]"
        >
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent)]">
              <Pencil size={20} className="text-[var(--on-accent)]" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-bold leading-tight">手动管理记忆</h2>
              <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
                自己增删改已记录的记忆：选范围和对象（群名/人名），只记事实、尽量带原话依据，敏感信息会被拦下。保存后立即出现在下方列表，尚未同步，需同步到机器人配置，告诉Muse执行同步。
              </p>
            </div>
          </div>

          {feedback ? (
            <p
              aria-live="polite"
              className={`mt-4 flex items-start gap-2 rounded-2xl p-3.5 text-sm leading-relaxed ${
                feedback.ok ? "bg-emerald-50 text-emerald-900" : "bg-red-50 text-red-900"
              }`}
            >
              {feedback.ok ? (
                <Check size={16} className="mt-0.5 shrink-0" aria-hidden />
              ) : (
                <TriangleAlert size={16} className="mt-0.5 shrink-0" aria-hidden />
              )}
              <span>{feedback.text}</span>
            </p>
          ) : null}

          {adding ? (
            <div className="mt-4">
              <h3 className="mb-3 text-base font-bold">新增一条记忆</h3>
              <MemoryEntryForm
                initial={{
                  scope: "群",
                  target: "",
                  category: "事实",
                  content: "",
                  evidence: "",
                  status: "生效中",
                }}
                submitLabel="保存新增"
                pending={createEntry.isPending}
                onSubmit={(values) => createEntry.mutate(values)}
                onCancel={() => setAdding(false)}
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setAdding(true);
                setEditingId(null);
                setDeletingId(null);
                setFeedback(null);
              }}
              disabled={manageBusy}
              className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-1.5 rounded-full bg-[var(--accent)] px-5 text-base font-bold text-[var(--on-accent)] active:opacity-80 disabled:opacity-40"
            >
              <Plus size={18} aria-hidden />
              新增一条记忆
            </button>
          )}
        </section>

        <section aria-label="已记录记忆" className="mt-6">
          <div className="mb-3 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <h2 className="flex items-center gap-1.5 text-lg font-bold">
              <Brain size={18} className="text-[var(--accent-dark)]" aria-hidden />
              已记录记忆
            </h2>
            <span className="text-xs text-[var(--dim)]">
              共 {data.entries.length} 条 · 生效中 {activeCount} 条 · 按范围筛选、关键词搜索
            </span>
          </div>

          <label className="relative block">
            <Search
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--dim)]"
              aria-hidden
            />
            <input
              type="search"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="搜记忆，比如：群名、人名、喜好"
              aria-label="搜索已记录记忆"
              className="w-full rounded-full border border-[var(--border)] bg-[var(--surface)] py-2.5 pl-10 pr-4 text-sm outline-none placeholder:text-[var(--dim)] focus:border-[var(--accent)]"
            />
          </label>
          <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="按范围查看已记录记忆">
            {["全部范围", ...MEMORY_SCOPES].map((scope) => {
              const count =
                scope === "全部范围"
                  ? data.entries.length
                  : data.entries.filter((e) => e.scope === scope).length;
              return (
                <button
                  key={scope}
                  type="button"
                  onClick={() => setScopeFilter(scope)}
                  aria-pressed={scopeFilter === scope}
                  className={
                    scopeFilter === scope
                      ? "rounded-full bg-[var(--accent)] px-4 py-1.5 text-sm font-semibold tabular-nums text-[var(--on-accent)]"
                      : "rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-1.5 text-sm tabular-nums text-[var(--dim)]"
                  }
                >
                  {scope}（{count}）
                </button>
              );
            })}
          </div>

          {data.entries.length === 0 ? (
            <p className="mt-4 rounded-3xl bg-[var(--surface)] px-4 py-8 text-center text-sm leading-relaxed text-[var(--dim)] shadow-[0_2px_14px_rgba(37,99,235,0.08)]">
              还没有已记录的记忆条目。聊天里说「记住……」会记进对应群/人；也可以点上方「新增一条记忆」手动添加。
            </p>
          ) : visibleEntries.length === 0 ? (
            <p className="mt-4 rounded-3xl bg-[var(--surface)] px-4 py-8 text-center text-sm text-[var(--dim)] shadow-[0_2px_14px_rgba(37,99,235,0.08)]">
              这个范围/关键词下没有记忆，换个范围或清空搜索试试。
            </p>
          ) : (
            <div className="mt-4 overflow-hidden rounded-3xl bg-[var(--surface)] shadow-[0_2px_14px_rgba(37,99,235,0.08)]">
              <ol className="divide-y divide-[var(--border)]">
                {visibleEntries.map((entry, i) => (
                  <li key={entry.id} className="flex gap-3 p-4">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--surface-alt)] text-sm font-bold tabular-nums text-[var(--accent-dark)]">
                      {i + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      {editingId === entry.id ? (
                        <>
                          <h3 className="mb-3 text-base font-bold">编辑这条记忆</h3>
                          <MemoryEntryForm
                            key={entry.id}
                            initial={{
                              scope: entry.scope,
                              target: entry.target,
                              category: entry.category,
                              content: entry.content,
                              evidence: entry.evidence ?? "",
                              status: entry.status,
                            }}
                            submitLabel="保存修改"
                            pending={updateEntry.isPending}
                            onSubmit={(values) => updateEntry.mutate({ id: entry.id, values })}
                            onCancel={() => setEditingId(null)}
                          />
                        </>
                      ) : (
                        <>
                          <p className="text-base font-bold leading-snug">{entry.content}</p>
                          {entry.evidence ? (
                            <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
                              原话依据：{entry.evidence}
                            </p>
                          ) : null}
                          <p className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-[var(--dim)]">
                            <span className="rounded-full bg-[var(--bg)] px-2.5 py-0.5 font-medium text-[var(--text)]">
                              {entry.scope} · {entry.target}
                            </span>
                            <span className="rounded-full bg-[var(--bg)] px-2.5 py-0.5 font-medium text-[var(--text)]">
                              {entry.category}
                            </span>
                            <span
                              className={`rounded-full px-2.5 py-0.5 font-semibold ${MEMORY_STATUS_STYLE[entry.status] ?? "bg-slate-200 text-slate-700"}`}
                            >
                              {entry.status}
                            </span>
                            {entry.source ? <span>{entry.source}</span> : null}
                          </p>
                          {deletingId === entry.id ? (
                            <div className="mt-3 rounded-2xl bg-red-50 p-3.5">
                              <p className="text-sm font-bold leading-relaxed text-red-900">
                                确认删除这条记忆？只删这一条，删了不能恢复。
                              </p>
                              <div className="mt-2.5 flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => deleteEntry.mutate(entry.id)}
                                  disabled={deleteEntry.isPending}
                                  aria-label={`确认删除记忆：${entry.content}`}
                                  className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-red-500 px-4 text-sm font-bold text-white active:opacity-80 disabled:opacity-40"
                                >
                                  <Trash2 size={15} aria-hidden />
                                  {deleteEntry.isPending ? "删除中…" : "确认删除"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeletingId(null)}
                                  disabled={deleteEntry.isPending}
                                  className="inline-flex min-h-11 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 text-sm font-medium text-[var(--dim)] active:opacity-70 disabled:opacity-40"
                                >
                                  取消
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="mt-3 flex gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingId(entry.id);
                                  setDeletingId(null);
                                  setAdding(false);
                                  setFeedback(null);
                                }}
                                disabled={manageBusy}
                                aria-label={`编辑记忆：${entry.content}`}
                                className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-[var(--surface-alt)] px-4 text-sm font-semibold text-[var(--accent-dark)] active:opacity-70 disabled:opacity-40"
                              >
                                <Pencil size={15} aria-hidden />
                                编辑
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setDeletingId(entry.id);
                                  setEditingId(null);
                                  setFeedback(null);
                                }}
                                disabled={manageBusy}
                                aria-label={`删除记忆：${entry.content}`}
                                className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-red-50 px-4 text-sm font-semibold text-red-600 active:opacity-70 disabled:opacity-40"
                              >
                                <Trash2 size={15} aria-hidden />
                                删除
                              </button>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </section>

        <div className="mt-7 flex flex-wrap gap-2" role="group" aria-label="按分类查看记忆系统规则">
          {[{ id: "全部", name: "全部" }, ...data.categories].map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.id)}
              aria-pressed={category === c.id}
              className={
                category === c.id
                  ? "rounded-full bg-[var(--accent)] px-4 py-1.5 text-sm font-semibold text-[var(--on-accent)]"
                  : "rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-1.5 text-sm text-[var(--dim)]"
              }
            >
              {c.name}
            </button>
          ))}
        </div>

        {visibleCats.map((cat) => {
          const Icon = MEMORY_CATEGORY_ICONS[cat.id] ?? Brain;
          return (
            <section key={cat.id} aria-label={cat.name} className="mt-6">
              <div className="mb-3 flex items-baseline gap-2">
                <h2 className="flex items-center gap-1.5 text-lg font-bold">
                  <Icon size={18} className="text-[var(--accent-dark)]" aria-hidden />
                  {cat.name}
                </h2>
                <span className="text-xs text-[var(--dim)]">{cat.desc}</span>
              </div>
              <div className="overflow-hidden rounded-3xl bg-[var(--surface)] shadow-[0_2px_14px_rgba(37,99,235,0.08)]">
                <ul className="divide-y divide-[var(--border)]">
                  {cat.items.map((item) => (
                    <li key={item.title} className="p-4">
                      <h3 className="text-base font-bold">{item.title}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{item.text}</p>
                      {item.example ? (
                        <div className="mt-2.5 flex items-center gap-2 rounded-2xl bg-[var(--bg)] py-1.5 pl-3.5 pr-1.5">
                          <code className="min-w-0 flex-1 break-all text-sm leading-snug">
                            {item.example}
                          </code>
                          <CopyExample text={item.example} label={item.title} />
                        </div>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          );
        })}

        <button
          type="button"
          onClick={onBack}
          className="mt-8 inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-full bg-[var(--accent)] px-5 text-sm font-bold text-[var(--on-accent)] active:opacity-80"
        >
          <ArrowLeft size={16} aria-hidden />
          返回面板
        </button>
      </main>
    </div>
  );
}

// ── AstrBot WebUI 风格控制面（示例） ──
// 左侧深色侧边栏导航 + 右侧内容区；手机上侧边栏收成顶部深色导航条。
// 打开先显示本地缓存快照、后台静默刷新（禁止空白转圈）：getPanel 结果
// 存 localStorage，下次打开作为 initialData 立即渲染，同时后台 refetch。
type Control = Panel["control"];
type ControlGroup = Control["groups"][number];
type ControlConfigValues = Omit<Control["config"], "savedAt">;

const NAV = [
  { id: "overview", label: "概览", short: "概览", icon: LayoutDashboard, desc: "在线状态、能力、账号与部署" },
  { id: "groups", label: "群管理", short: "群管理", icon: UsersRound, desc: "4 个群的开关与骰子状态" },
  { id: "ghost", label: "幽灵接话骰子", short: "骰子", icon: Dices, desc: "保底骰规则、冷却与日上限" },
  { id: "welcome", label: "欢迎退群开关", short: "欢迎退群", icon: UserPlus, desc: "各群欢迎 / 退群通知开关与模板" },
  { id: "cold", label: "冷场话题", short: "冷场", icon: Snowflake, desc: "冷场抛话题开关与节奏" },
  { id: "plugins", label: "插件", short: "插件", icon: Puzzle, desc: "插件卡片与开关，变更记待同步清单" },
  { id: "keys", label: "Key / 模型", short: "Key模型", icon: KeyRound, desc: "快模型闲聊连接状态、总开关与主备模型（Key 不显示）" },
  { id: "memory", label: "记忆", short: "记忆", icon: Brain, desc: "记忆系统规则与已记录记忆" },
  { id: "feedback", label: "反馈", short: "反馈", icon: ClipboardList, desc: "示例问题库与每日汇总" },
  { id: "logs", label: "日志", short: "日志", icon: ScrollText, desc: "最近事件摘要" },
  { id: "stats", label: "统计", short: "统计", icon: Gauge, desc: "处理量、骰子、记忆与反馈计数" },
  { id: "skills", label: "技能", short: "技能", icon: Sparkles, desc: "技能清单、触发方式与规则清单" },
] as const;
type PageId = (typeof NAV)[number]["id"];

// 左侧导航自定义拖动排序（示例 用户要求）：每个模块右侧有拖动手柄，
// 按住上下（手机网格里任意方向）滑动实时换位，松手自动保存到服务端
// panel_prefs，下次打开还是这个顺序；手机顶部网格用同一顺序。
// 归一化：去掉未知/重复 id，缺的模块按默认顺序补末尾，新增模块不丢。
const DEFAULT_NAV_ORDER: PageId[] = NAV.map((n) => n.id);
function normalizeNavOrder(order: readonly string[] | undefined): PageId[] {
  const seen = new Set<string>();
  const out: PageId[] = [];
  for (const id of order ?? []) {
    if ((DEFAULT_NAV_ORDER as string[]).includes(id) && !seen.has(id)) {
      seen.add(id);
      out.push(id as PageId);
    }
  }
  for (const id of DEFAULT_NAV_ORDER) {
    if (!seen.has(id)) out.push(id);
  }
  return out;
}
function moveNavItem(order: PageId[], from: number, to: number): PageId[] {
  if (from === to || from < 0 || to < 0 || from >= order.length || to >= order.length) {
    return order;
  }
  const next = [...order];
  const [item] = next.splice(from, 1);
  if (!item) return order;
  next.splice(to, 0, item);
  return next;
}

const WELCOME_KEYS: Record<string, keyof ControlConfigValues> = {
  tiktoh: "welcome示例群",
  test: "welcomeTest",
  qingqi1: "welcomeGroupA",
  qingqi2: "welcomeGroupB",
};
const FAREWELL_KEYS: Record<string, keyof ControlConfigValues> = {
  tiktoh: "farewell示例群",
  test: "farewellTest",
  qingqi1: "farewellGroupA",
  qingqi2: "farewellGroupB",
};
// 每群下次中奖概率（不是起步率）：骰子快照状态里每群一个滑杆，
// 保存后进入待同步，同步到机器人后下次掷骰按这个概率，之后正常递增/重置。
const DICE_NEXT_KEYS: Record<
  string,
  "diceNext示例群Percent" | "diceNextTestPercent" | "diceNextGroupAPercent" | "diceNextGroupBPercent"
> = {
  tiktoh: "diceNext示例群Percent",
  test: "diceNextTestPercent",
  qingqi1: "diceNextGroupAPercent",
  qingqi2: "diceNextGroupBPercent",
};

type PluginKey =
  | "pluginLinkParse"
  | "pluginToolkit"
  | "pluginGames"
  | "pluginFeedback"
  | "coldTopicEnabled"
  | "pluginMemoryExtract"
  | "pluginWelcomeFarewell"
  | "pluginGhostDice"
  | "fastChatEnabled"
  | "pluginMemePack"
  | "pluginGroupDaily"
  | "pluginRoulette"
  | "pluginSlangLearn"
  | "pluginMoodChat"
  | "pluginYejing"
  | "pluginHumanlike"
  | "pluginElfRpg"
  | "pluginVirtualWorld"
  | "pluginSongRequest"
  | "pluginPointsCheckin"
  | "pluginAdRecall"
  | "pluginGroupImageGen"
  | "pluginLotteryGuess"
  | "pluginCharacterSelfie"
  | "pluginRssSubscribe"
  | "pluginBilibiliSubscribe"
  | "pluginRaiseCat"
  | "pluginMultiVoiceTts"
  | "pluginNasaDaily"
  | "pluginKnowledgeFaq";

// AstrBot 复刻插件整合分组（第一批 9 个 + 第二批 12 个，共 21 个）。
const REPLICA_GROUPS = ["陪伴拟人", "娱乐游戏", "群管理与知识", "订阅资讯"] as const;
type ReplicaGroup = (typeof REPLICA_GROUPS)[number];

const PLUGINS: {
  key: PluginKey;
  name: string;
  icon: LucideIcon;
  desc: string;
  detail: string;
  // AstrBot 复刻插件：默认关闭，用户自己开启；徽标用「未开启 / 已开启」。
  replica?: boolean;
  group?: ReplicaGroup;
}[] = [
  {
    key: "pluginLinkParse",
    name: "链接解析",
    icon: Link2,
    desc: "抖音 / B站链接自动解析，群里光甩链接就触发，不用 @。",
    detail: "引用回复「正在解析中，请稍等」→ 预览卡 → 视频直发 → 失败回退原画直链，不发文件。",
  },
  {
    key: "pluginToolkit",
    name: "工具包",
    icon: Wrench,
    desc: "群里有人发「工具包」，回复示例订阅链接（只发文字）。",
    detail: "别的机器人已回复过就不重复发；没人回复时才补发。",
  },
  {
    key: "pluginGames",
    name: "游戏",
    icon: Dices,
    desc: "抽签、掷骰子、今日心情、随机表情，群里娱乐小玩法。",
    detail: "私聊和群里都能玩，普通回复的语音 / 文字比例不影响游戏结果。",
  },
  {
    key: "pluginFeedback",
    name: "反馈收集",
    icon: ClipboardList,
    desc: "示例反馈群问题记录：同样问题合并只记一次，管理员 解答记已解决 + 解法。",
    detail: "24 小时收集，每天 08:00 汇总推送；每收集一条新反馈在群里回复已记录。",
  },
  {
    key: "coldTopicEnabled",
    name: "冷场话题",
    icon: Snowflake,
    desc: "群里冷场超过 2 小时，白天主动抛话题暖场。",
    detail: "07:00–23:00、每群每天最多 1 次；和「冷场话题」页是同一个开关。",
  },
  {
    key: "pluginMemoryExtract",
    name: "记忆提炼",
    icon: Brain,
    desc: "每晚 23:56 提炼群记忆：分群分人、只记事实带原话依据。",
    detail: "敏感信息不记，旧记忆淡忘、新事实覆盖旧的；条目在「记忆」页查看。",
  },
  {
    key: "pluginWelcomeFarewell",
    name: "欢迎退群",
    icon: UserPlus,
    desc: "新人进群发欢迎、有人退群发送别，事件驱动 1–3 秒。",
    detail: "各群单独开关在「欢迎退群开关」页（示例群B欢迎关、退群暂停）；这里是插件总开关。",
  },
  {
    key: "pluginGhostDice",
    name: "幽灵骰子",
    icon: Ghost,
    desc: "幽灵接话保底骰：合格消息掷骰决定接不接话，潜水不刷屏。",
    detail: "每群独立，起步概率和每群下次中奖概率都可在「幽灵接话骰子」页滑杆自定义（下次概率在骰子快照状态里每群一个滑杆，不是起步率），保存后进入待同步、同步后下次按新概率掷；没中 +10%、封顶 100%、中了重置回起步值；冷却 5 分钟/群、每天每群最多 15 次、00:00–07:00 静默。",
  },
  {
    key: "fastChatEnabled",
    name: "快模型闲聊",
    icon: KeyRound,
    desc: "群闲聊走快模型秒回（约 2 秒），难题仍回 Muse 大脑；智谱 glm-4-flash 免费主用，硅基流动未连接备用。",
    detail: "和「Key / 模型」页是同一个总开关，主/备模型也在那页选；关掉后群闲聊回 Muse 大脑（30–60 秒）。Key 不显示、不落空间。",
  },
  {
    key: "pluginMemePack",
    name: "表情包管理",
    icon: Sticker,
    desc: "自动收藏群里发的表情包，按情绪和关键词分类，聊天时斗图回复。",
    detail: "收集到的表情包去重打标签；接话时按语境挑一张发，不连发刷屏。",
    replica: true,
    group: "陪伴拟人",
  },
  {
    key: "pluginGroupDaily",
    name: "群日报",
    icon: Newspaper,
    desc: "每天生成一份群聊日报：热词、活跃榜、昨日名场面。",
    detail: "汇总前一天的群聊精华发到群里，错过聊天也能一眼补完。",
    replica: true,
    group: "群管理与知识",
  },
  {
    key: "pluginRoulette",
    name: "左轮对决",
    icon: Crosshair,
    desc: "群小游戏：轮流对自己扣扳机，中弹淘汰，看谁活到最后。",
    detail: "群里喊开始就能玩，子弹位置随机，每轮自动报战况。",
    replica: true,
    group: "娱乐游戏",
  },
  {
    key: "pluginSlangLearn",
    name: "自学习黑话",
    icon: BookOpenText,
    desc: "自动学习群里的黑话和梗词，学会之后听得懂、也接得上。",
    detail: "新词出现多次后记进词库，结合上下文理解意思，不乱用。",
    replica: true,
    group: "陪伴拟人",
  },
  {
    key: "pluginMoodChat",
    name: "主动聊天情绪",
    icon: HeartPulse,
    desc: "机器人有自己的情绪状态，主动找人聊天时语气随情绪变化。",
    detail: "开心时话多、累了话少，情绪随互动和时间自然起伏。",
    replica: true,
    group: "陪伴拟人",
  },
  {
    key: "pluginYejing",
    name: "业镜静默接话",
    icon: Eye,
    desc: "静默旁听群聊，只在最合适的时机接一句，不抢话不刷屏。",
    detail: "比幽灵骰子更克制：多数时候只看，冷场或被需要时才出声。",
    replica: true,
    group: "陪伴拟人",
  },
  {
    key: "pluginHumanlike",
    name: "拟人分句淡忘",
    icon: Split,
    desc: "回复像真人一样分句发、带停顿，旧记忆随时间自然淡忘。",
    detail: "长回复拆成几条短句陆续发；不重要的旧事慢慢忘，重要的留着。",
    replica: true,
    group: "陪伴拟人",
  },
  {
    key: "pluginElfRpg",
    name: "精灵RPG",
    icon: Swords,
    desc: "群里养精灵的 RPG 小游戏：捕捉、升级、组队打怪。",
    detail: "群友各养各的精灵，聊天活跃攒经验，定时开团打 Boss。",
    replica: true,
    group: "娱乐游戏",
  },
  {
    key: "pluginVirtualWorld",
    name: "虚拟世界",
    icon: Globe,
    desc: "群虚拟世界：地图探索、随机事件、群友一起推进剧情。",
    detail: "机器人在群里主持世界运转，群友的行动会改变剧情走向。",
    replica: true,
    group: "娱乐游戏",
  },
  {
    key: "pluginSongRequest",
    name: "聚合点歌",
    icon: Music,
    desc: "群里点歌：说歌名就搜多平台音源，把歌曲发到群里。",
    detail: "聚合多个音乐平台找歌，优先发能直接听的语音/卡片，找不到会说明。",
    replica: true,
    group: "娱乐游戏",
  },
  {
    key: "pluginPointsCheckin",
    name: "积分签到",
    icon: CalendarCheck,
    desc: "每日签到攒积分，连续签到有加成，群里有积分排行榜。",
    detail: "签到、查积分、看排行都在群里完成，积分可和群游戏联动消耗。",
    replica: true,
    group: "娱乐游戏",
  },
  {
    key: "pluginAdRecall",
    name: "群管广告撤回",
    icon: Megaphone,
    desc: "自动识别群里的广告和刷屏消息，撤回并提醒发送者。",
    detail: "按关键词、链接和重复刷屏规则判定，正常聊天不误伤；撤回记录可查。",
    replica: true,
    group: "群管理与知识",
  },
  {
    key: "pluginGroupImageGen",
    name: "群内生图",
    icon: ImagePlus,
    desc: "群里喊一声就能生图：描述想要的画面，生成后发回群里。",
    detail: "群友发提示词即可出图，带排队和冷却，避免刷屏和滥用。",
    replica: true,
    group: "娱乐游戏",
  },
  {
    key: "pluginLotteryGuess",
    name: "抽奖猜数字",
    icon: Ticket,
    desc: "群抽奖和猜数字小游戏：开奖、报名、猜中得奖一条龙。",
    detail: "群主或群友发起抽奖，机器人主持报名与开奖；猜数字按范围提示大小。",
    replica: true,
    group: "娱乐游戏",
  },
  {
    key: "pluginCharacterSelfie",
    name: "角色自拍",
    icon: Camera,
    desc: "机器人角色自拍：按场景和心情生成自拍图发到群里。",
    detail: "喊「来张自拍」就按当前场景出图，形象保持一致，不频繁刷图。",
    replica: true,
    group: "陪伴拟人",
  },
  {
    key: "pluginRssSubscribe",
    name: "RSS订阅",
    icon: Rss,
    desc: "订阅 RSS 源，有新文章自动推送到群里。",
    detail: "加订阅、看列表、退订都在群里操作，推送只发标题加链接不刷屏。",
    replica: true,
    group: "订阅资讯",
  },
  {
    key: "pluginBilibiliSubscribe",
    name: "B站订阅",
    icon: Tv,
    desc: "订阅 B站 UP 主，更新新视频或开播时推送到群里。",
    detail: "按 UP 主订阅，更新提醒带封面和链接；和链接解析共用 B站通道。",
    replica: true,
    group: "订阅资讯",
  },
  {
    key: "pluginRaiseCat",
    name: "养猫",
    icon: Cat,
    desc: "群里云养猫：喂食、逗猫、看猫的状态和成长。",
    detail: "群友一起照顾一只猫，喂食玩耍攒亲密度，猫会随机卖萌和闹脾气。",
    replica: true,
    group: "陪伴拟人",
  },
  {
    key: "pluginMultiVoiceTts",
    name: "多音色TTS",
    icon: AudioWaveform,
    desc: "多种音色语音合成：选音色把文字读成语音发群里。",
    detail: "可切换不同音色朗读，普通回复的语音比例仍按现行设置走。",
    replica: true,
    group: "群管理与知识",
  },
  {
    key: "pluginNasaDaily",
    name: "NASA每日图",
    icon: Rocket,
    desc: "每天推送一张 NASA 天文图，带中文说明。",
    detail: "固定时间发到群里，图片加简介，错过也能喊一声补发当天图。",
    replica: true,
    group: "订阅资讯",
  },
  {
    key: "pluginKnowledgeFaq",
    name: "知识库FAQ",
    icon: Library,
    desc: "群知识库问答：常见问题自动按知识库内容回答。",
    detail: "问题命中知识库就直接答，没命中不瞎编；条目可增删维护。",
    replica: true,
    group: "群管理与知识",
  },
];

const PANEL_CACHE_KEY = "onebot-control-panel-cache-v10";

function readPanelCache(): { data: Panel; at: number } | null {
  try {
    const raw = window.localStorage.getItem(PANEL_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { data?: Panel; at?: number };
    if (!parsed.data || typeof parsed.at !== "number") return null;
    if (!parsed.data.control || !Array.isArray(parsed.data.control.groups)) return null;
    return { data: parsed.data, at: parsed.at };
  } catch {
    return null;
  }
}

function Badge({
  tone,
  children,
}: {
  tone: "ok" | "off" | "info" | "warn";
  children: ReactNode;
}) {
  const style =
    tone === "ok"
      ? "bg-emerald-100 text-emerald-800"
      : tone === "warn"
        ? "bg-amber-100 text-amber-800"
        : tone === "info"
          ? "bg-[var(--surface-alt)] text-[var(--accent-dark)]"
          : "bg-slate-200 text-slate-600";
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${style}`}>
      {children}
    </span>
  );
}

function Card({
  title,
  hint,
  children,
  className = "",
}: {
  title?: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-2xl bg-[var(--surface)] p-5 shadow-[0_1px_4px_rgba(15,23,42,0.06)] ring-1 ring-[var(--border)] ${className}`}
    >
      {title ? (
        <div className="mb-3 flex flex-wrap items-baseline gap-2">
          <h2 className="text-base font-bold">{title}</h2>
          {hint ? <span className="text-xs text-[var(--dim)]">{hint}</span> : null}
        </div>
      ) : null}
      {children}
    </section>
  );
}

function StatCard({
  icon: Icon,
  value,
  label,
  sub,
}: {
  icon: LucideIcon;
  value: string;
  label: string;
  sub?: string;
}) {
  return (
    <div className="rounded-2xl bg-[var(--surface)] p-4 shadow-[0_1px_4px_rgba(15,23,42,0.06)] ring-1 ring-[var(--border)]">
      <div className="flex items-center gap-2 text-[var(--dim)]">
        <Icon size={15} aria-hidden />
        <span className="text-xs font-medium">{label}</span>
      </div>
      <p className="mt-1.5 text-2xl font-bold tabular-nums leading-none">{value}</p>
      {sub ? <p className="mt-1.5 text-xs leading-relaxed text-[var(--dim)]">{sub}</p> : null}
    </div>
  );
}

/** inbox 积压卡：带「立即清理」按钮，派Muse清队列，清完自动刷新剩余条数。 */
function InboxStatCard({ control }: { control: Control }) {
  const queryClient = useQueryClient();
  const [phase, setPhase] = useState<
    "idle" | "starting" | "running" | "done" | "failed"
  >("idle");
  const [taskId, setTaskId] = useState<string | null>(null);
  const [startedAt, setStartedAt] = useState(0);
  const [message, setMessage] = useState<string | null>(null);

  const clearNow = useMutation({
    mutationFn: () => api.clearInboxNow({}),
    onMutate: () => {
      setPhase("starting");
      setMessage(null);
    },
    onSuccess: (result) => {
      setTaskId(result.taskId);
      setStartedAt(Date.now());
      setPhase(result.taskId ? "running" : "done");
      setMessage(result.message);
    },
    onError: (error) => {
      setPhase("failed");
      setMessage(`立即清理没启动起来：${error.message}`);
    },
  });

  const busy = phase === "starting" || phase === "running";

  useEffect(() => {
    if (phase !== "running" || !taskId) return;
    let cancelled = false;
    const timer = window.setInterval(() => {
      void (async () => {
        if (Date.now() - startedAt > 10 * 60 * 1000) {
          window.clearInterval(timer);
          if (!cancelled) {
            setPhase("idle");
            setMessage(
              "这次清理等得有点久，先不等了。清完后剩余条数会自动更新到这张卡上，稍后回来看看；也可以再点一次「立即清理」。",
            );
            void queryClient.invalidateQueries({ queryKey: ["panel"] });
          }
          return;
        }
        try {
          const result = await api.getClearInboxStatus({ taskId });
          if (cancelled) return;
          if (result.status === "completed") {
            window.clearInterval(timer);
            await queryClient.invalidateQueries({ queryKey: ["panel"] });
            if (cancelled) return;
            const fresh = queryClient.getQueryData<Panel>(["panel"]);
            const cleared = fresh?.control.inboxClearedCount;
            const remaining = fresh?.control.inboxBacklog;
            setPhase("done");
            setMessage(
              cleared !== null && cleared !== undefined && remaining !== undefined
                ? `清理完成，清掉 ${cleared} 条，还剩 ${remaining} 条。`
                : "清理完成，剩余条数已更新到这张卡上。",
            );
          } else if (result.status === "failed" || result.status === "not_found") {
            window.clearInterval(timer);
            setPhase("failed");
            setMessage("这次清理没完成，点「立即清理」再试一次。");
            void queryClient.invalidateQueries({ queryKey: ["panel"] });
          }
        } catch {
          // 轮询失败先不打断，下一轮再查；超时逻辑会兜底。
        }
      })();
    }, 8000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, taskId, startedAt]);

  return (
    <div className="rounded-2xl bg-[var(--surface)] p-4 shadow-[0_1px_4px_rgba(15,23,42,0.06)] ring-1 ring-[var(--border)]">
      <div className="flex items-center gap-2 text-[var(--dim)]">
        <Inbox size={15} aria-hidden />
        <span className="text-xs font-medium">inbox 积压</span>
      </div>
      <p className="mt-1.5 text-2xl font-bold tabular-nums leading-none">
        {control.inboxBacklog}
      </p>
      <p className="mt-1.5 text-xs leading-relaxed text-[var(--dim)]">
        条待处理 · 处理中 {control.inboxProcessing} 条
        {control.inboxLastClearedAt
          ? ` · 上次清理 ${new Date(control.inboxLastClearedAt).toLocaleString("zh-CN", { hour12: false })}${
              control.inboxClearedCount !== null
                ? `，清掉 ${control.inboxClearedCount} 条`
                : ""
            }`
          : ""}
      </p>
      <button
        type="button"
        disabled={busy}
        onClick={() => clearNow.mutate()}
        aria-label="立即清理 inbox 积压"
        className="mt-3 inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--on-accent)] active:opacity-70 disabled:opacity-60"
      >
        <Trash2 size={15} aria-hidden />
        {busy ? "清理中…" : "立即清理"}
      </button>
      {message ? (
        <p
          className={`mt-2 text-xs leading-relaxed ${
            phase === "failed" ? "text-red-600" : "text-[var(--dim)]"
          }`}
          aria-live="polite"
        >
          {message}
        </p>
      ) : control.inboxCleanupNote ? (
        <p className="mt-2 text-xs leading-relaxed text-[var(--dim)]">
          {control.inboxCleanupNote}
        </p>
      ) : null}
    </div>
  );
}

function DiceBar({ percent, label }: { percent: number; label: string }) {
  return (
    <div>
      <div
        className="h-2.5 overflow-hidden rounded-full bg-[var(--border)]"
        role="progressbar"
        aria-label={label}
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="h-full rounded-full bg-[var(--accent)] transition-all"
          style={{ width: `${Math.min(100, Math.max(0, percent))}%` }}
        />
      </div>
      <div className="mt-1 flex justify-between text-[11px] tabular-nums text-[var(--dim)]">
        <span>0%</span>
        <span className="font-bold text-[var(--accent-dark)]">下次 {percent}%</span>
        <span>100% 必中</span>
      </div>
    </div>
  );
}

function GroupDiceCard({
  group,
  savedNextPercent,
  value,
  diceInitialPercent,
  diceStepPercent = 10,
  onChange,
}: {
  group: ControlGroup;
  // 已保存的下次中奖概率（与快照不同 = 已保存待同步）。
  savedNextPercent?: number;
  // 滑杆当前值（可编辑时传入，含未保存修改）。
  value?: number;
  diceInitialPercent?: number;
  diceStepPercent?: number;
  onChange?: (value: number) => void;
}) {
  const editable = onChange !== undefined && value !== undefined;
  const shownPercent = editable ? value : group.diceNextPercent;
  const unsaved = editable && savedNextPercent !== undefined && value !== savedNextPercent;
  const pendingSync =
    savedNextPercent !== undefined && savedNextPercent !== group.diceNextPercent;
  return (
    <div className="rounded-2xl bg-[var(--bg)] p-4 ring-1 ring-[var(--border)]">
      <div className="flex flex-wrap items-center gap-1.5">
        <h3 className="text-sm font-bold">{group.name}</h3>
        <Badge tone={group.diceRolls > 0 ? "warn" : "info"}>
          {group.diceRolls > 0
            ? `已掷 ${group.diceRolls} 次没中`
            : group.diceHits > 0
              ? `已中 ${group.diceHits} 次`
              : "未掷"}
        </Badge>
        {unsaved ? (
          <Badge tone="warn">
            快照下次 {group.diceNextPercent}% → 待保存 {value}%
          </Badge>
        ) : pendingSync ? (
          <Badge tone="warn">已保存下次 {savedNextPercent}% · 待同步</Badge>
        ) : null}
      </div>
      <p className="mt-1 text-xs leading-relaxed text-[var(--dim)]">{group.diceNote}</p>
      <div className="mt-2.5">
        <DiceBar percent={shownPercent} label={`${group.name}下次接话概率`} />
      </div>
      {editable ? (
        <div className="mt-1 border-t border-[var(--border)]">
          <SliderField
            label={`${group.name}下次中奖概率`}
            desc="改的是这一群下一次掷骰的中奖概率，不是起步率；保存后进入待同步，同步到机器人后下次按这个概率掷。"
            value={value}
            min={1}
            max={100}
            step={1}
            unit="%"
            onChange={onChange}
          />
          <div
            className="flex flex-wrap items-center gap-2 pb-1"
            role="group"
            aria-label={`${group.name}下次概率快捷预设`}
          >
            <span className="text-xs text-[var(--dim)]">快捷预设</span>
            {[10, 50, 80, 100].map((preset) => (
              <button
                key={preset}
                type="button"
                aria-label={`${group.name}下次概率设为 ${preset}%`}
                aria-pressed={value === preset}
                onClick={() => onChange(preset)}
                className={`min-h-9 rounded-full px-3.5 text-sm font-semibold tabular-nums active:opacity-70 ${
                  value === preset
                    ? "bg-[var(--accent)] text-[var(--on-accent)]"
                    : "bg-[var(--surface-alt)] text-[var(--accent-dark)]"
                }`}
              >
                {preset}%
              </button>
            ))}
          </div>
          <p className="pb-1 pt-2 text-xs leading-relaxed text-[var(--dim)]" aria-live="polite">
            {value >= 100
              ? `同步后下次 ${value}% 必中接话；中了重置回起步概率${diceInitialPercent !== undefined ? ` ${diceInitialPercent}%` : ""}，之后正常递增/重置。`
              : `同步后下次按 ${value}% 掷；没中下一次升到 ${Math.min(100, value + diceStepPercent)}%，中了重置回起步概率${diceInitialPercent !== undefined ? ` ${diceInitialPercent}%` : ""}，之后正常递增/重置。`}
          </p>
        </div>
      ) : pendingSync ? (
        <p className="mt-1.5 text-xs leading-relaxed text-[var(--dim)]">
          已保存下次 {savedNextPercent}% 待同步，同步到机器人后下次按 {savedNextPercent}%
          掷，之后没中 +{diceStepPercent}%、中了重置回起步概率。
        </p>
      ) : null}
    </div>
  );
}

function SaveBar({
  dirty,
  saving,
  feedback,
  savedAt,
  onSave,
}: {
  dirty: boolean;
  saving: boolean;
  feedback: { ok: boolean; text: string } | null;
  savedAt: number | null;
  onSave: () => void;
}) {
  return (
    <div className="mt-4 rounded-2xl bg-[var(--surface-alt)] p-4">
      <div className="flex flex-wrap items-center gap-3">
        <p className="min-w-0 flex-1 text-xs leading-relaxed text-[var(--dim)]" aria-live="polite">
          {dirty
            ? "有未保存的修改，点「保存配置」后尚未同步，需同步到机器人配置。"
            : savedAt
              ? `配置已保存（${new Date(savedAt).toLocaleString("zh-CN", { hour12: false })}），已保存在空间内，尚未同步；需同步到机器人配置后才生效。`
              : "当前是现行配置，改动开关/滑杆后点「保存配置」，保存后需同步到机器人配置才生效（尚未同步）。"}
        </p>
        <button
          type="button"
          onClick={onSave}
          disabled={!dirty || saving}
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)] px-5 text-sm font-bold text-[var(--on-accent)] active:opacity-80 disabled:opacity-40"
        >
          <Save size={16} aria-hidden />
          {saving ? "保存中…" : "保存配置"}
        </button>
      </div>
      {feedback ? (
        <p
          aria-live="polite"
          className={`mt-3 flex items-start gap-2 rounded-xl p-3 text-sm leading-relaxed ${
            feedback.ok ? "bg-emerald-50 text-emerald-900" : "bg-red-50 text-red-900"
          }`}
        >
          {feedback.ok ? (
            <Check size={16} className="mt-0.5 shrink-0" aria-hidden />
          ) : (
            <TriangleAlert size={16} className="mt-0.5 shrink-0" aria-hidden />
          )}
          <span>{feedback.text}</span>
        </p>
      ) : null}
    </div>
  );
}

const LOG_LEVEL_STYLE: Record<string, string> = {
  骰子: "bg-amber-100 text-amber-800",
  欢迎: "bg-emerald-100 text-emerald-800",
  退群: "bg-slate-200 text-slate-700",
  系统: "bg-[var(--surface-alt)] text-[var(--accent-dark)]",
  解析: "bg-cyan-100 text-cyan-800",
  模型: "bg-violet-100 text-violet-800",
};

function LogsPage({ control }: { control: Control }) {
  const [level, setLevel] = useState("全部");
  const levels = ["全部", ...Array.from(new Set(control.logs.map((l) => l.level)))];
  const visible = level === "全部" ? control.logs : control.logs.filter((l) => l.level === level);
  return (
    <Card title="最近事件" hint={`快照 ${control.snapshotAt} · 不含群号 / QQ 号 / IP`}>
      <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="按类型筛选日志">
        {levels.map((l) => (
          <button
            key={l}
            type="button"
            onClick={() => setLevel(l)}
            aria-pressed={level === l}
            className={
              level === l
                ? "rounded-full bg-[var(--accent)] px-3.5 py-1.5 text-sm font-semibold text-[var(--on-accent)]"
                : "rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-1.5 text-sm text-[var(--dim)]"
            }
          >
            {l}
          </button>
        ))}
      </div>
      {visible.length === 0 ? (
        <p className="py-6 text-center text-sm text-[var(--dim)]">这个类型暂时没有事件。</p>
      ) : (
        <ol className="divide-y divide-[var(--border)]">
          {visible.map((log, i) => (
            <li key={`${log.timeLabel}-${log.group}-${i}`} className="flex gap-3 py-3">
              <span
                className={`h-fit shrink-0 rounded-md px-2 py-0.5 text-xs font-bold ${LOG_LEVEL_STYLE[log.level] ?? "bg-slate-200 text-slate-700"}`}
              >
                {log.level}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm leading-relaxed">{log.text}</p>
                <p className="mt-0.5 text-xs tabular-nums text-[var(--dim)]">
                  {log.timeLabel} · {log.group}
                </p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}

export function App() {
  const queryClient = useQueryClient();
  const [cached] = useState(readPanelCache);
  const panel = useQuery({
    queryKey: ["panel"],
    queryFn: () => api.getPanel({}),
    initialData: cached?.data,
    initialDataUpdatedAt: cached?.at,
    refetchInterval: 60_000,
  });
  const [page, setPage] = useState<PageId>("overview");
  const [filter, setFilter] = useState<Filter>("全部");
  const [keyword, setKeyword] = useState("");
  const [config, setConfig] = useState<ControlConfigValues | null>(null);
  const [configDirty, setConfigDirty] = useState(false);
  const [configFeedback, setConfigFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  // 导航拖动排序：dragPreview 是拖动中的实时预览顺序，松手才保存。
  const [dragPreview, setDragPreview] = useState<{ id: PageId; order: PageId[] } | null>(null);
  const dragRef = useRef<{
    id: PageId;
    order: PageId[];
    mode: "list" | "grid";
    container: HTMLElement;
  } | null>(null);
  const [navFeedback, setNavFeedback] = useState<string | null>(null);

  // 后台刷新拿到新数据后写回本地缓存，下次打开先显示快照再静默刷新。
  useEffect(() => {
    if (!panel.data || panel.isFetching) return;
    try {
      window.localStorage.setItem(
        PANEL_CACHE_KEY,
        JSON.stringify({ data: panel.data, at: panel.dataUpdatedAt || Date.now() }),
      );
    } catch {
      // 缓存写失败不影响面板使用。
    }
  }, [panel.data, panel.dataUpdatedAt, panel.isFetching]);

  // 配置跟随服务器保存值（有未保存修改时不覆盖正在调的内容）。
  const serverConfig = panel.data?.control.config;
  useEffect(() => {
    if (!serverConfig || configDirty) return;
    const { savedAt: _savedAt, ...values } = serverConfig;
    setConfig(values);
  }, [serverConfig, configDirty]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [page]);

  const features = useMemo(() => {
    const all = panel.data?.features ?? [];
    const kw = keyword.trim().toLowerCase();
    return all.filter((f) => {
      if (filter !== "全部" && f.category !== filter) return false;
      if (!kw) return true;
      return `${f.name} ${f.desc} ${f.trigger} ${f.example}`.toLowerCase().includes(kw);
    });
  }, [panel.data, filter, keyword]);

  const updateConfig = <K extends keyof ControlConfigValues>(
    key: K,
    value: ControlConfigValues[K],
  ) => {
    setConfig((prev) => (prev ? { ...prev, [key]: value } : prev));
    setConfigDirty(true);
    setConfigFeedback(null);
  };

  const saveConfig = useMutation({
    mutationFn: async () => {
      if (!config) throw new Error("配置还没加载好，稍后再保存。");
      return api.saveControlConfig(config);
    },
    onSuccess: (saved) => {
      const { savedAt: _savedAt, ...values } = saved;
      setConfig(values);
      setConfigDirty(false);
      setConfigFeedback({
        ok: true,
        text: `配置已保存（${new Date(saved.savedAt ?? Date.now()).toLocaleString("zh-CN", { hour12: false })}），尚未同步，需同步到机器人配置；告诉Muse执行同步后机器人按新配置运行，同步前仍按旧配置。`,
      });
      void queryClient.invalidateQueries({ queryKey: ["panel"] });
    },
    onError: (error) => {
      setConfigFeedback({
        ok: false,
        text: `保存失败：${error.message}修改还在页面上，点「保存配置」重试。`,
      });
    },
  });

  // 导航排序保存：先乐观更新面板缓存（顺序立刻生效），服务端存 panel_prefs；
  // 保存失败恢复原顺序并在导航旁说明。只影响面板显示，不进待同步清单。
  const saveNavOrder = useMutation({
    mutationFn: (vars: { order: PageId[]; previous: PageId[] }) =>
      api.saveNavOrder({ order: vars.order }),
    onSuccess: (saved) => {
      queryClient.setQueryData<Panel>(["panel"], (old) =>
        old ? { ...old, navOrder: saved.order } : old,
      );
      setNavFeedback(null);
    },
    onError: (error, vars) => {
      queryClient.setQueryData<Panel>(["panel"], (old) =>
        old ? { ...old, navOrder: vars.previous } : old,
      );
      setNavFeedback(`排序没保存上：${error.message}已恢复原来的顺序，再拖一次重试。`);
    },
  });

  const commitNavOrder = (order: PageId[]) => {
    const previous = normalizeNavOrder(panel.data?.navOrder);
    if (order.join(",") === previous.join(",")) return;
    queryClient.setQueryData<Panel>(["panel"], (old) =>
      old ? { ...old, navOrder: order } : old,
    );
    saveNavOrder.mutate({ order, previous });
  };

  const startNavDrag = (
    e: ReactPointerEvent<HTMLButtonElement>,
    id: PageId,
    mode: "list" | "grid",
    order: PageId[],
  ) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const container = e.currentTarget.closest<HTMLElement>("[data-nav-container]");
    if (!container) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { id, order, mode, container };
    setDragPreview({ id, order });
    setNavFeedback(null);
  };

  const moveNavDrag = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const children = Array.from(drag.container.children) as HTMLElement[];
    const first = children[0];
    if (!first) return;
    const firstRect = first.getBoundingClientRect();
    const count = drag.order.length;
    let target: number;
    if (drag.mode === "list") {
      const second = children[1];
      const pitch = second
        ? second.getBoundingClientRect().top - firstRect.top
        : firstRect.height;
      if (pitch <= 0) return;
      target = Math.floor((e.clientY - firstRect.top) / pitch);
    } else {
      const cols = 4;
      const second = children[1];
      const below = children[cols];
      const pitchX = second
        ? second.getBoundingClientRect().left - firstRect.left
        : firstRect.width;
      const pitchY = below
        ? below.getBoundingClientRect().top - firstRect.top
        : firstRect.height;
      if (pitchX <= 0 || pitchY <= 0) return;
      const col = Math.max(0, Math.min(cols - 1, Math.floor((e.clientX - firstRect.left) / pitchX)));
      const row = Math.max(
        0,
        Math.min(Math.ceil(count / cols) - 1, Math.floor((e.clientY - firstRect.top) / pitchY)),
      );
      target = row * cols + col;
    }
    target = Math.max(0, Math.min(count - 1, target));
    const from = drag.order.indexOf(drag.id);
    if (from < 0 || from === target) return;
    const order = moveNavItem(drag.order, from, target);
    dragRef.current = { ...drag, order };
    setDragPreview({ id: drag.id, order });
  };

  const endNavDrag = () => {
    const drag = dragRef.current;
    dragRef.current = null;
    setDragPreview(null);
    if (drag) commitNavOrder(drag.order);
  };

  const cancelNavDrag = () => {
    dragRef.current = null;
    setDragPreview(null);
  };

  // 手柄聚焦后方向键也能排序（Home/End 到首/尾），不用拖。
  const navGripKeyDown = (
    e: ReactKeyboardEvent<HTMLButtonElement>,
    id: PageId,
    order: PageId[],
  ) => {
    const index = order.indexOf(id);
    let target: number | null = null;
    if (e.key === "ArrowUp" || e.key === "ArrowLeft") target = index - 1;
    else if (e.key === "ArrowDown" || e.key === "ArrowRight") target = index + 1;
    else if (e.key === "Home") target = 0;
    else if (e.key === "End") target = order.length - 1;
    if (target === null || index < 0) return;
    e.preventDefault();
    commitNavOrder(
      moveNavItem(order, index, Math.max(0, Math.min(order.length - 1, target))),
    );
  };

  const data = panel.data;
  const control = data?.control;
  const activeNav = NAV.find((n) => n.id === page) ?? NAV[0];
  const navBadges: Partial<Record<PageId, string>> = data
    ? {
        overview: data.statusLabel,
        groups: `${control?.groups.length ?? 0} 群`,
        memory: `${data.memoryModule.entries.length}`,
        feedback: `${data.groupFeedback.entries.length}`,
        plugins: config ? `${PLUGINS.filter((pl) => config[pl.key]).length}/${PLUGINS.length}` : undefined,
        keys: config ? (config.fastChatEnabled ? "已开" : "已关") : undefined,
        skills: `${data.features.length}`,
      }
    : {};
  // 当前导航顺序：拖动中用预览顺序，否则用服务端保存的自定义顺序。
  const navOrder = dragPreview?.order ?? normalizeNavOrder(data?.navOrder);
  const orderedNav = navOrder
    .map((id) => NAV.find((n) => n.id === id))
    .filter((n): n is (typeof NAV)[number] => Boolean(n));
  const navIsCustom = navOrder.join(",") !== DEFAULT_NAV_ORDER.join(",");

  const sidebar = (
    <>
      <div className="flex items-center gap-2.5 px-4 pb-4 pt-5">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)]">
          <Bot size={22} className="text-white" aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="truncate text-base font-bold leading-tight text-white">OneBot 控制面</p>
          <p className="flex items-center gap-1.5 text-xs text-[var(--sidebar-dim)]">
            <span className="online-dot h-2 w-2 shrink-0 rounded-full bg-emerald-400" aria-hidden />
            {control ? `QQ 在线 · ${control.bridgeLabel}` : "连接状态确认中"}
          </p>
        </div>
      </div>
      <div className="flex items-center justify-between gap-2 px-4 pb-1.5">
        <p className="text-[11px] leading-snug text-[var(--sidebar-dim)]">
          按住右侧手柄拖动排序
        </p>
        {navIsCustom ? (
          <button
            type="button"
            onClick={() => commitNavOrder(DEFAULT_NAV_ORDER)}
            aria-label="恢复导航默认顺序"
            className="flex shrink-0 items-center gap-1 rounded-md px-1.5 py-1 text-[11px] font-semibold text-[var(--sidebar-text)] active:bg-[var(--sidebar-surface)]"
          >
            <RotateCcw size={12} aria-hidden />
            恢复默认
          </button>
        ) : null}
      </div>
      <nav
        data-nav-container
        aria-label="控制面导航"
        className="flex-1 space-y-0.5 overflow-y-auto px-2.5 pb-3"
      >
        {orderedNav.map((item, index) => {
          const Icon = item.icon;
          const active = page === item.id;
          const dragging = dragPreview?.id === item.id;
          return (
            <div key={item.id} className={`relative ${dragging ? "z-10" : ""}`}>
              <button
                type="button"
                onClick={() => setPage(item.id)}
                aria-current={active ? "page" : undefined}
                aria-label={`打开${item.label}页`}
                className={`flex min-h-11 w-full items-center gap-2.5 rounded-xl py-2 pl-3 pr-10 text-left text-sm transition-colors ${
                  active
                    ? "bg-[var(--accent)] font-bold text-white"
                    : "text-[var(--sidebar-text)] active:bg-[var(--sidebar-surface)]"
                } ${dragging ? "bg-[var(--sidebar-surface)] shadow-lg ring-2 ring-white/70" : ""}`}
              >
                <Icon size={17} className="shrink-0" aria-hidden />
                <span className="min-w-0 flex-1 truncate">{item.label}</span>
                {navBadges[item.id] ? (
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                      active ? "bg-white/20 text-white" : "bg-[var(--sidebar-surface)] text-[var(--sidebar-dim)]"
                    }`}
                  >
                    {navBadges[item.id]}
                  </span>
                ) : null}
              </button>
              <button
                type="button"
                aria-label={`拖动排序：${item.label}，当前第 ${index + 1} 位。按住上下滑动调整，或聚焦后用上下方向键移动`}
                title="按住上下拖动排序"
                onPointerDown={(e) => startNavDrag(e, item.id, "list", navOrder)}
                onPointerMove={moveNavDrag}
                onPointerUp={endNavDrag}
                onPointerCancel={cancelNavDrag}
                onKeyDown={(e) => navGripKeyDown(e, item.id, navOrder)}
                className={`absolute right-0.5 top-1/2 flex h-10 w-8 -translate-y-1/2 touch-none select-none items-center justify-center rounded-lg ${
                  dragging ? "cursor-grabbing text-white" : "cursor-grab"
                } ${active || dragging ? "text-white/90" : "text-[var(--sidebar-dim)]"}`}
              >
                <GripVertical size={16} aria-hidden />
              </button>
            </div>
          );
        })}
      </nav>
      {navFeedback ? (
        <p aria-live="polite" className="px-4 pb-2 text-xs leading-relaxed text-amber-300">
          {navFeedback}
        </p>
      ) : null}
      <div className="border-t border-white/10 px-4 py-3.5 text-xs leading-relaxed text-[var(--sidebar-dim)]">
        {control ? (
          <>
            <p className="tabular-nums">
              已处理 {control.processedMessages} 条 · inbox 积压 {control.inboxBacklog} · 处理中 {control.inboxProcessing}
            </p>
            <p className="mt-0.5">快照 {control.snapshotAt}</p>
          </>
        ) : (
          <p>正在读取机器人状态…</p>
        )}
        <p className="mt-0.5" aria-live="polite">
          {panel.isFetching ? "后台静默刷新中…" : "打开先显示缓存快照，后台自动刷新"}
        </p>
      </div>
    </>
  );

  const shell = (content: ReactNode) => (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <SafeAreaTopScrim backgroundColor="var(--sidebar)" />
      <div className="flex min-h-screen">
        <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col bg-[var(--sidebar)] md:flex">
          {sidebar}
        </aside>
        <div className="min-w-0 flex-1">
          <header className="bg-[var(--sidebar)] text-[var(--sidebar-text)] md:hidden">
            <div className="flex items-center gap-2.5 px-4 pb-2 pt-4">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)]">
                <Bot size={20} className="text-white" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-base font-bold leading-tight text-white">OneBot 控制面</p>
                <p className="flex items-center gap-1.5 text-xs text-[var(--sidebar-dim)]">
                  <span className="online-dot h-2 w-2 shrink-0 rounded-full bg-emerald-400" aria-hidden />
                  {control
                    ? `QQ 在线 · ${control.bridgeLabel} · 快照 ${control.snapshotAt}`
                    : "连接状态确认中"}
                </p>
              </div>
              {panel.isFetching ? (
                <span className="shrink-0 text-xs text-[var(--sidebar-dim)]" aria-live="polite">
                  刷新中…
                </span>
              ) : null}
            </div>
            <div className="flex items-center justify-between gap-2 px-4 pb-1.5">
              <p className="text-[11px] leading-snug text-[var(--sidebar-dim)]">
                按住右侧手柄滑动排序
              </p>
              {navIsCustom ? (
                <button
                  type="button"
                  onClick={() => commitNavOrder(DEFAULT_NAV_ORDER)}
                  aria-label="恢复导航默认顺序"
                  className="flex shrink-0 items-center gap-1 rounded-md px-1.5 py-1 text-[11px] font-semibold text-[var(--sidebar-text)] active:bg-[var(--sidebar-surface)]"
                >
                  <RotateCcw size={12} aria-hidden />
                  恢复默认
                </button>
              ) : null}
            </div>
            <nav
              data-nav-container
              aria-label="控制面导航"
              className="grid grid-cols-4 gap-1 px-3 pb-3"
            >
              {orderedNav.map((item, index) => {
                const Icon = item.icon;
                const active = page === item.id;
                const dragging = dragPreview?.id === item.id;
                return (
                  <div key={item.id} className={`relative ${dragging ? "z-10" : ""}`}>
                    <button
                      type="button"
                      onClick={() => setPage(item.id)}
                      aria-current={active ? "page" : undefined}
                      aria-label={`打开${item.label}页`}
                      className={`flex min-h-12 w-full flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 pl-0.5 pr-5 text-[11px] leading-tight ${
                        active
                          ? "bg-[var(--accent)] font-bold text-white"
                          : "bg-[var(--sidebar-surface)] text-[var(--sidebar-text)]"
                      } ${dragging ? "shadow-lg ring-2 ring-white/70" : ""}`}
                    >
                      <Icon size={16} aria-hidden />
                      <span className="whitespace-nowrap">{item.short}</span>
                    </button>
                    <button
                      type="button"
                      aria-label={`拖动排序：${item.label}，当前第 ${index + 1} 位。按住滑动调整，或聚焦后用方向键移动`}
                      title="按住滑动排序"
                      onPointerDown={(e) => startNavDrag(e, item.id, "grid", navOrder)}
                      onPointerMove={moveNavDrag}
                      onPointerUp={endNavDrag}
                      onPointerCancel={cancelNavDrag}
                      onKeyDown={(e) => navGripKeyDown(e, item.id, navOrder)}
                      className={`absolute right-0 top-0 flex h-full w-6 touch-none select-none items-center justify-center rounded-r-xl ${
                        dragging ? "cursor-grabbing text-white" : "cursor-grab"
                      } ${active || dragging ? "text-white/90" : "text-[var(--sidebar-dim)]"}`}
                    >
                      <GripVertical size={14} aria-hidden />
                    </button>
                  </div>
                );
              })}
            </nav>
            {navFeedback ? (
              <p aria-live="polite" className="px-4 pb-2.5 text-xs leading-relaxed text-amber-300">
                {navFeedback}
              </p>
            ) : null}
          </header>
          <main className="mx-auto w-full max-w-5xl px-4 pb-24 pt-5 sm:px-6">{content}</main>
        </div>
      </div>
    </div>
  );

  if (!data || !control || !config) {
    if (panel.error && !data) {
      return shell(
        <Card title="面板没打开" hint="状态快照也没读到">
          <p className="text-sm leading-relaxed text-[var(--dim)]">
            连接机器人状态失败，点下面重试；左侧导航和各页开关会在连上后显示。
          </p>
          <button
            type="button"
            onClick={() => panel.refetch()}
            className="mt-4 inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-[var(--accent)] px-5 text-sm font-bold text-[var(--on-accent)] active:opacity-80"
          >
            <RefreshCw size={16} aria-hidden />
            重新加载
          </button>
        </Card>,
      );
    }
    return shell(
      <div className="space-y-4" aria-live="polite">
        <Card title="正在连接机器人状态" hint="首次打开没有缓存快照，马上就好">
          <p className="text-sm leading-relaxed text-[var(--dim)]">
            正在读取 QQ 在线状态、4 个群和保底骰状态；这次读到后会存一份缓存快照，下次打开先显示快照、后台静默刷新，不再等。
          </p>
        </Card>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-hidden>
          {["已处理消息", "inbox 积压", "所在群", "记忆条目"].map((label) => (
            <div
              key={label}
              className="rounded-2xl bg-[var(--surface)] p-4 ring-1 ring-[var(--border)]"
            >
              <p className="text-xs text-[var(--dim)]">{label}</p>
              <p className="mt-1.5 text-2xl font-bold leading-none text-[var(--dim)]">—</p>
            </div>
          ))}
        </div>
      </div>,
    );
  }

  const trial = data.serverTrial;
  const trialStartMs = new Date(`${trial.startedAt}T00:00:00`).getTime();
  const trialEndMs = new Date(`${trial.expiresAt}T00:00:00`).getTime();
  const trialTotalDays = Math.max(1, Math.round((trialEndMs - trialStartMs) / 86400000));
  const trialDaysLeft = Math.min(
    trialTotalDays,
    Math.max(0, Math.ceil((trialEndMs - Date.now()) / 86400000)),
  );
  const trialPct = Math.min(100, Math.max(0, Math.round((trialDaysLeft / trialTotalDays) * 100)));
  const voicePercent = data.chatConstraints.voiceReplyPercent;
  const diceRollsTotal = control.groups.reduce((sum, g) => sum + g.diceRolls + g.diceHits, 0);
  const feedbackResolved = data.groupFeedback.entries.filter((e) => e.status === "已解决").length;
  const memoryActive = data.memoryModule.entries.filter((e) => e.status === "生效中").length;

  const saveBar = (
    <SaveBar
      dirty={configDirty}
      saving={saveConfig.isPending}
      feedback={configFeedback}
      savedAt={control.config.savedAt}
      onSave={() => saveConfig.mutate()}
    />
  );

  const pageHeader = (
    <div className="mb-4 flex flex-wrap items-end gap-x-3 gap-y-1">
      <h1 className="text-xl font-bold leading-tight">{activeNav.label}</h1>
      <p className="text-sm text-[var(--dim)]">{activeNav.desc}</p>
      <span className="ml-auto">
        <Badge tone="ok">
          <span className="online-dot h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden />
          在线 · 快照 {control.snapshotAt}
        </Badge>
      </span>
    </div>
  );

  let content: ReactNode = null;

  if (page === "overview") {
    content = (
      <div className="space-y-4">
        <Card>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-bold">{data.botName}</h2>
            <Badge tone="ok">QQ 在线 · {data.dutyStatus}</Badge>
            <Badge tone="info">{control.bridgeLabel}</Badge>
            <Badge tone="info">{control.qqVersionLabel}</Badge>
          </div>
          <p className="mt-2.5 text-sm leading-relaxed text-[var(--dim)]">{data.summary}</p>
          <p className="mt-1.5 text-xs tabular-nums text-[var(--dim)]">
            状态快照 {control.snapshotAt} · 面板记录更新于 {data.updatedAt} · 打开先显示缓存快照、后台静默刷新
          </p>
        </Card>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard icon={MessagesSquare} value={`${control.processedMessages}`} label="已处理消息" sub="条（快照）" />
          <InboxStatCard control={control} />
          <StatCard icon={UsersRound} value={`${control.groups.length}`} label="所在群" sub="示例群 / 测试 / 示例群A / 示例群B" />
          <StatCard
            icon={Brain}
            value={`${data.memoryModule.entries.length}`}
            label="记忆条目"
            sub={`生效中 ${memoryActive} 条`}
          />
        </div>

        <Card title="保底骰快照状态" hint="每群独立 · 没中 +10% · 中了重置 · 下次概率在骰子页可调">
          <div className="grid gap-3 sm:grid-cols-2">
            {control.groups.map((g) => (
              <GroupDiceCard
                key={g.id}
                group={g}
                savedNextPercent={control.config[DICE_NEXT_KEYS[g.id] ?? "diceNext示例群Percent"]}
                diceStepPercent={control.ghost.diceStepPercent}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => setPage("ghost")}
            className="mt-3 inline-flex min-h-11 items-center gap-0.5 rounded-xl bg-[var(--surface-alt)] px-4 text-sm font-semibold text-[var(--accent-dark)] active:opacity-70"
          >
            去幽灵接话骰子页调节
            <ChevronRight size={16} aria-hidden />
          </button>
        </Card>

        <Card title="能力概览" hint="按感官分，一眼看全">
          <div className="overflow-hidden rounded-xl ring-1 ring-[var(--border)]">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="bg-[var(--surface-alt)] text-xs text-[var(--dim)]">
                  <th scope="col" className="px-4 py-2.5 font-semibold">感官</th>
                  <th scope="col" className="px-2 py-2.5 font-semibold">能力</th>
                  <th scope="col" className="hidden px-4 py-2.5 font-semibold sm:table-cell">怎么触发</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {data.senses.map((s) => (
                  <tr key={s.sense}>
                    <th scope="row" className="whitespace-nowrap px-4 py-3 font-bold">
                      {s.sense}
                    </th>
                    <td className="px-2 py-3 leading-relaxed text-[var(--dim)]">
                      {s.ability}
                      <span className="mt-0.5 block text-xs text-[var(--accent-dark)] sm:hidden">{s.how}</span>
                    </td>
                    <td className="hidden px-4 py-3 text-[var(--accent-dark)] sm:table-cell">{s.how}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card title="定时服务" hint="催睡叫醒走 QQ 私聊 · 群反馈暂时只收 示例反馈群">
          <ul className="grid gap-3 sm:grid-cols-2">
            {data.schedules.map((r) => (
              <li key={r.name} className="rounded-2xl bg-[var(--bg)] p-4 ring-1 ring-[var(--border)]">
                <p className="flex flex-wrap items-center gap-1.5 text-base font-bold">
                  {r.name}
                  <Badge tone="info">{r.time}</Badge>
                  <Badge tone="ok">已启用</Badge>
                </p>
                <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">{r.text}</p>
                {r.name === "群反馈每日汇总" ? (
                  <button
                    type="button"
                    onClick={() => setPage("feedback")}
                    className="mt-3 inline-flex min-h-11 items-center gap-0.5 rounded-xl bg-[var(--surface-alt)] px-4 text-sm font-semibold text-[var(--accent-dark)] active:opacity-70"
                  >
                    打开反馈页
                    <ChevronRight size={16} aria-hidden />
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        </Card>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card title="账号管理" hint="当前登录的 QQ 账号">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--surface-alt)]">
                <Bot size={22} className="text-[var(--accent-dark)]" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-base font-bold">{data.account.nickname}</p>
                <p className="text-xs text-[var(--dim)]">{data.account.deploymentLabel}</p>
              </div>
              <Badge tone="ok">{data.account.statusLabel}</Badge>
            </div>
            <dl className="mt-3 divide-y divide-[var(--border)]">
              {[
                ["自动登录", data.account.autoLoginLabel],
                ["部署位置", data.account.deploymentLabel],
                ["免费试用到期", `${trial.expiresAt}（还剩 ${trialDaysLeft} 天）`],
                ["好友数", data.account.friendCountLabel],
                ["群数", data.account.groupCountLabel],
              ].map(([label, value]) => (
                <div key={label} className="flex items-center justify-between gap-4 py-2.5">
                  <dt className="shrink-0 text-sm text-[var(--dim)]">{label}</dt>
                  <dd className="text-right text-sm font-medium">{value}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-3 rounded-2xl bg-[var(--bg)] p-4 ring-1 ring-[var(--border)]">
              <h3 className="flex items-center gap-2 text-sm font-bold">
                <QrCode size={16} className="text-[var(--accent-dark)]" aria-hidden />
                掉线了怎么重新扫码登录
              </h3>
              <ol className="mt-2.5 space-y-2">
                {data.account.rescanSteps.map((step, i) => (
                  <li key={step} className="flex gap-2.5 text-sm leading-relaxed text-[var(--dim)]">
                    <span className="flex h-5 w-5 shrink-0 translate-y-0.5 items-center justify-center rounded-full bg-[var(--accent)] text-xs font-bold text-[var(--on-accent)]">
                      {i + 1}
                    </span>
                    <span className="min-w-0 flex-1">{step}</span>
                  </li>
                ))}
              </ol>
              <div className="mt-3 flex items-center gap-2 rounded-2xl bg-[var(--surface)] py-1.5 pl-3.5 pr-1.5 ring-1 ring-[var(--border)]">
                <code className="min-w-0 flex-1 break-all text-sm leading-snug">{data.account.rescanExample}</code>
                <CopyExample text={data.account.rescanExample} label="重新扫码登录" />
              </div>
            </div>
            <p className="mt-3 flex items-start gap-2 rounded-2xl bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-900">
              <ShieldAlert size={15} className="mt-0.5 shrink-0" aria-hidden />
              <span>
                <span className="font-bold">账号风险提示：</span>
                {data.account.riskNote}
              </span>
            </p>
            <p className="mt-2.5 flex items-start gap-2 text-xs leading-relaxed text-[var(--dim)]">
              <TriangleAlert size={14} className="mt-0.5 shrink-0" aria-hidden />
              面板不显示群号、QQ 号和登录凭据；查好友、群列表或处理申请，直接对 Muse 说就行。
            </p>
          </Card>

          <Card title="部署与试用" hint="你的服务器 · 国内服务器">
            <dl className="divide-y divide-[var(--border)]">
              {data.deployment.map((row) => (
                <div key={row.label} className="flex items-center justify-between gap-4 py-2.5 first:pt-0">
                  <dt className="shrink-0 text-sm text-[var(--dim)]">{row.label}</dt>
                  <dd className="text-right text-sm font-medium">{row.value}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-3 rounded-2xl bg-[var(--bg)] p-4 ring-1 ring-[var(--border)]">
              <div className="flex flex-wrap items-center gap-2">
                <Wallet size={16} className="text-[var(--accent-dark)]" aria-hidden />
                <h3 className="text-sm font-bold">
                  {trial.providerLabel} · {trial.planLabel}
                </h3>
                <span className="ml-auto text-sm font-bold tabular-nums">
                  还剩 {trialDaysLeft} 天
                  <span className="ml-1 font-normal text-[var(--dim)]">/ 试用共 {trialTotalDays} 天</span>
                </span>
              </div>
              <div
                className="mt-3 h-2.5 overflow-hidden rounded-full bg-[var(--border)]"
                role="progressbar"
                aria-label="免费试用剩余比例"
                aria-valuenow={trialPct}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div className="h-full rounded-full bg-[var(--accent)]" style={{ width: `${trialPct}%` }} />
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-[var(--dim)]">
                试用 {trial.startedAt} 开始、{trial.expiresAt} 到期，还剩 {trialPct}%。{trial.note}
              </p>
            </div>
            <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-[var(--dim)]">
              <Server size={14} className="mt-0.5 shrink-0" aria-hidden />
              示例，健康检查在线、抖音和 B站链接解析都已测通；旧服务器上的 QQ 和解析已停，避免双开顶号。
            </p>
            <p className="mt-2 flex items-start gap-2 text-xs leading-relaxed text-[var(--dim)]">
              <Cloud size={14} className="mt-0.5 shrink-0" aria-hidden />
              看不懂的技能可以直接在 QQ 里问 OneBot，或去「技能」页搜。
            </p>
          </Card>
        </div>
      </div>
    );
  } else if (page === "groups") {
    content = (
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          {control.groups.map((g) => (
            <Card key={g.id}>
              <div className="flex flex-wrap items-center gap-1.5">
                <h2 className="text-base font-bold">{g.name}</h2>
                <Badge tone="ok">守群中</Badge>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[var(--dim)]">{g.note}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                <Badge tone={config[WELCOME_KEYS[g.id] ?? "welcome示例群"] ? "ok" : "off"}>
                  欢迎{config[WELCOME_KEYS[g.id] ?? "welcome示例群"] ? "开" : "关"}
                </Badge>
                <Badge tone={config[FAREWELL_KEYS[g.id] ?? "farewell示例群"] ? "ok" : "off"}>
                  退群通知{config[FAREWELL_KEYS[g.id] ?? "farewell示例群"] ? "开" : "暂停"}
                </Badge>
                {control.config[DICE_NEXT_KEYS[g.id] ?? "diceNext示例群Percent"] !==
                g.diceNextPercent ? (
                  <Badge tone="warn">
                    骰子下次已保存 {control.config[DICE_NEXT_KEYS[g.id] ?? "diceNext示例群Percent"]}%
                    · 待同步（快照 {g.diceNextPercent}%）
                  </Badge>
                ) : (
                  <Badge tone="info">骰子下次 {g.diceNextPercent}%</Badge>
                )}
                <Badge tone={config.coldTopicEnabled ? "ok" : "off"}>
                  冷场话题{config.coldTopicEnabled ? "开" : "关"}
                </Badge>
              </div>
              <div className="mt-3">
                <DiceBar percent={g.diceNextPercent} label={`${g.name}下次接话概率`} />
                <p className="mt-1 text-xs text-[var(--dim)]">{g.diceNote}</p>
              </div>
            </Card>
          ))}
        </div>
        <Card title="群开关去哪改" hint="改完保存，尚未同步，需同步到机器人配置">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setPage("welcome")}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-[var(--surface-alt)] px-4 text-sm font-semibold text-[var(--accent-dark)] active:opacity-70"
            >
              <UserPlus size={16} aria-hidden />
              欢迎退群开关
            </button>
            <button
              type="button"
              onClick={() => setPage("ghost")}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-[var(--surface-alt)] px-4 text-sm font-semibold text-[var(--accent-dark)] active:opacity-70"
            >
              <Dices size={16} aria-hidden />
              幽灵接话骰子
            </button>
            <button
              type="button"
              onClick={() => setPage("cold")}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-[var(--surface-alt)] px-4 text-sm font-semibold text-[var(--accent-dark)] active:opacity-70"
            >
              <Snowflake size={16} aria-hidden />
              冷场话题
            </button>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-[var(--dim)]">
            面板只显示群名，不显示群号、QQ 号和 IP。反馈解法库在 示例反馈群，每天 08:00 汇总，Muse在「反馈」页。
          </p>
        </Card>
      </div>
    );
  } else if (page === "ghost") {
    content = (
      <div className="space-y-4">
        <Card title="保底骰怎么玩" hint="中了才接话，没中继续潜水">
          <p className="text-sm leading-relaxed text-[var(--dim)]">
            每群一颗独立的保底骰：合格消息出现就掷，初始 {config.diceInitialPercent}% 概率接话；没中下一次
            +{control.ghost.diceStepPercent}%，封顶 {control.ghost.diceCapPercent}% 必中；中了接话并重置回初始概率。
            冷却 {config.ghostCooldownMinutes} 分钟/群，每天每群最多 {config.ghostDailyLimit} 次，{control.ghost.quietLabel}。
            每群下一次的中奖概率也能单独改：下方「骰子快照状态」里每群一个滑杆（不是起步率），
            保存后进入待同步，同步到机器人后下次按新概率掷，之后正常递增/重置。
          </p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {control.ghost.scoring.map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between gap-3 rounded-xl bg-[var(--bg)] px-3.5 py-2.5 ring-1 ring-[var(--border)]"
              >
                <span className="text-sm">{row.label}</span>
                <span className="text-sm font-bold tabular-nums text-[var(--accent-dark)]">{row.points} 分</span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs leading-relaxed text-[var(--dim)]">{control.ghost.qualifiedNote}</p>
        </Card>

        <Card title="骰子起步概率" hint="滑杆自定义 1%–100%，保存后同步到机器人配置才生效">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-3xl font-bold tabular-nums leading-none">
              {config.diceInitialPercent}
              <span className="text-lg">%</span>
            </span>
            {config.diceInitialPercent !== control.config.diceInitialPercent ? (
              <Badge tone="warn">
                已保存 {control.config.diceInitialPercent}% → 待保存 {config.diceInitialPercent}%
              </Badge>
            ) : (
              <Badge tone="info">已保存 {control.config.diceInitialPercent}%</Badge>
            )}
            <span className="text-xs text-[var(--dim)]">
              每群重置后都从这个概率起步掷
            </span>
          </div>
          <SliderField
            label="幽灵接话骰子起步概率"
            desc="拖滑杆或填数字，1% 步进任意自定义；没中每次 +10%，封顶 100% 必中，中了重置回这个起步值。"
            value={config.diceInitialPercent}
            min={1}
            max={100}
            step={1}
            unit="%"
            onChange={(v) => updateConfig("diceInitialPercent", v)}
          />
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="起步概率快捷预设">
            <span className="text-xs text-[var(--dim)]">快捷预设</span>
            {[1, 5, 10, 20, 30, 50].map((preset) => (
              <button
                key={preset}
                type="button"
                aria-label={`起步概率设为 ${preset}%`}
                aria-pressed={config.diceInitialPercent === preset}
                onClick={() => updateConfig("diceInitialPercent", preset)}
                className={`min-h-9 rounded-full px-3.5 text-sm font-semibold tabular-nums active:opacity-70 ${
                  config.diceInitialPercent === preset
                    ? "bg-[var(--accent)] text-[var(--on-accent)]"
                    : "bg-[var(--surface-alt)] text-[var(--accent-dark)]"
                }`}
              >
                {preset}%
              </button>
            ))}
          </div>
          <div className="mt-3 rounded-xl bg-[var(--bg)] px-3.5 py-3 ring-1 ring-[var(--border)]">
            <p className="text-xs font-bold">按这个起步概率掷下去</p>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              {Array.from(
                { length: Math.ceil((100 - config.diceInitialPercent) / control.ghost.diceStepPercent) + 1 },
                (_, i) =>
                  Math.min(
                    control.ghost.diceCapPercent,
                    config.diceInitialPercent + i * control.ghost.diceStepPercent,
                  ),
              ).map((percent, i, seq) => (
                <span key={i} className="flex items-center gap-1.5">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums ${
                      i === 0
                        ? "bg-[var(--accent)] text-[var(--on-accent)]"
                        : percent >= control.ghost.diceCapPercent
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-[var(--surface-alt)] text-[var(--accent-dark)]"
                    }`}
                  >
                    {percent}%{percent >= control.ghost.diceCapPercent ? " 必中" : ""}
                  </span>
                  {i < seq.length - 1 ? (
                    <span className="text-xs text-[var(--dim)]" aria-hidden>
                      →
                    </span>
                  ) : null}
                </span>
              ))}
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[var(--dim)]">
              最多掷 {Math.ceil((100 - config.diceInitialPercent) / control.ghost.diceStepPercent) + 1}{" "}
              次必中接话；中了之后重置回 {config.diceInitialPercent}%。点下方「保存配置」保存，
              再告诉Muse同步到机器人配置，同步前机器人仍按旧起步概率掷。
            </p>
          </div>
          {saveBar}
        </Card>

        <Card
          title="骰子快照状态"
          hint={`快照 ${control.snapshotAt} · 每群下次中奖概率可滑杆自定义`}
        >
          <p className="mb-3 text-xs leading-relaxed text-[var(--dim)]">
            下面每群的滑杆改的是该群<strong className="text-[var(--text)]">下一次掷骰的中奖概率</strong>
            （不是起步率），1%–100% 可调。点「保存配置」后进入待同步清单，告诉Muse同步到机器人后，
            该群下次就按这个概率掷；之后没中 +{control.ghost.diceStepPercent}%、中了重置回起步概率{" "}
            {config.diceInitialPercent}%，正常递增/重置。同步前机器人仍按快照概率掷。
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {control.groups.map((g) => {
              const key = DICE_NEXT_KEYS[g.id] ?? "diceNext示例群Percent";
              return (
                <GroupDiceCard
                  key={g.id}
                  group={g}
                  savedNextPercent={control.config[key]}
                  value={config[key]}
                  diceInitialPercent={config.diceInitialPercent}
                  diceStepPercent={control.ghost.diceStepPercent}
                  onChange={(v) => updateConfig(key, v)}
                />
              );
            })}
          </div>
          {(() => {
            const dicePendingSync = control.groups.filter((g) => {
              const key = DICE_NEXT_KEYS[g.id] ?? "diceNext示例群Percent";
              return control.config[key] !== g.diceNextPercent;
            });
            const diceUnsaved = control.groups.filter((g) => {
              const key = DICE_NEXT_KEYS[g.id] ?? "diceNext示例群Percent";
              return config[key] !== control.config[key];
            });
            return (
              <>
                {diceUnsaved.length > 0 ? (
                  <div
                    className="mt-4 rounded-2xl bg-amber-50 p-4 text-sm leading-relaxed text-amber-900"
                    aria-live="polite"
                  >
                    <p className="font-bold">下次概率有未保存修改（{diceUnsaved.length} 群）</p>
                    <ul className="mt-1.5 list-inside list-disc">
                      {diceUnsaved.map((g) => {
                        const key = DICE_NEXT_KEYS[g.id] ?? "diceNext示例群Percent";
                        return (
                          <li key={g.id}>
                            {g.name}：已保存 {control.config[key]}% → 待保存 {config[key]}%
                          </li>
                        );
                      })}
                    </ul>
                    <p className="mt-1.5 text-xs">
                      点下方「保存配置」保存，保存后进入待同步清单。
                    </p>
                  </div>
                ) : null}
                {dicePendingSync.length > 0 ? (
                  <div
                    className="mt-4 rounded-2xl bg-amber-50 p-4 text-sm leading-relaxed text-amber-900"
                    aria-live="polite"
                  >
                    <p className="font-bold">
                      待同步清单（下次中奖概率 {dicePendingSync.length} 项，尚未同步到机器人）
                    </p>
                    <ul className="mt-1.5 list-inside list-disc">
                      {dicePendingSync.map((g) => {
                        const key = DICE_NEXT_KEYS[g.id] ?? "diceNext示例群Percent";
                        return (
                          <li key={g.id}>
                            {g.name}下次中奖概率：快照 {g.diceNextPercent}% → 已保存{" "}
                            {control.config[key]}%
                          </li>
                        );
                      })}
                    </ul>
                    <p className="mt-1.5 text-xs">
                      告诉Muse把清单同步到机器人配置；同步后各群下次掷骰按已保存概率，
                      之后没中 +{control.ghost.diceStepPercent}%、中了重置回起步概率{" "}
                      {config.diceInitialPercent}%，正常递增/重置。同步前仍按快照概率掷。
                    </p>
                  </div>
                ) : null}
              </>
            );
          })()}
          {saveBar}
        </Card>

        <Card title="幽灵接话配置" hint="滑杆可调，保存后需同步到机器人配置才生效（尚未同步）">
          <div className="divide-y divide-[var(--border)]">
            <SliderField
              label="幽灵接话冷却"
              desc="中了接话后，同一群至少隔这么久才能再掷骰接话。"
              value={config.ghostCooldownMinutes}
              min={0}
              max={60}
              unit="分钟/群"
              onChange={(v) => updateConfig("ghostCooldownMinutes", v)}
            />
            <SliderField
              label="每天每群接话上限"
              desc="每个群每天幽灵接话的次数上限，@、提问、链接解析不算在内。"
              value={config.ghostDailyLimit}
              min={0}
              max={50}
              unit="次"
              onChange={(v) => updateConfig("ghostDailyLimit", v)}
            />
          </div>
          <p className="pt-3 text-xs leading-relaxed text-[var(--dim)]">
            骰子起步概率在上方「骰子起步概率」卡片里用滑杆自定义，保存后同步。
          </p>
          {saveBar}
        </Card>

        <section aria-label="聊天约束调节">
          <SectionTitle title="聊天约束调节" hint="语音/文字比例等，手动调，保存后需同步到机器人配置才生效（尚未同步）" />
          <ChatConstraintsModule initial={data.chatConstraints} />
        </section>
      </div>
    );
  } else if (page === "welcome") {
    content = (
      <div className="space-y-4">
        <Card title="模板文案" hint="事件驱动秒识别，1–3 秒内发送">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl bg-[var(--bg)] p-4 ring-1 ring-[var(--border)]">
              <p className="flex items-center gap-1.5 text-sm font-bold">
                <UserPlus size={15} className="text-[var(--accent-dark)]" aria-hidden />
                欢迎文案
              </p>
              <p className="mt-1.5 text-sm leading-relaxed">{control.welcomeTemplate}</p>
              <p className="mt-1 text-xs text-[var(--dim)]">一句话完事，不带功能介绍。</p>
            </div>
            <div className="rounded-2xl bg-[var(--bg)] p-4 ring-1 ring-[var(--border)]">
              <p className="flex items-center gap-1.5 text-sm font-bold">
                <LogOut size={15} className="text-[var(--accent-dark)]" aria-hidden />
                退群文案
              </p>
              <p className="mt-1.5 text-sm leading-relaxed">{control.farewellTemplate}</p>
              <p className="mt-1 text-xs text-[var(--dim)]">用 QQ 号不用昵称，简短一句完事。</p>
            </div>
          </div>
        </Card>

        <Card title="各群开关" hint="保存后需同步到机器人配置才生效（尚未同步）">
          <div className="divide-y divide-[var(--border)]">
            {control.groups.map((g) => {
              const welcomeKey = WELCOME_KEYS[g.id] ?? "welcome示例群";
              const farewellKey = FAREWELL_KEYS[g.id] ?? "farewell示例群";
              return (
                <div key={g.id} className="py-1">
                  <h3 className="pt-3 text-sm font-bold">{g.name}</h3>
                  <ToggleField
                    label={`${g.name}欢迎开关`}
                    desc={
                      g.id === "qingqi2"
                        ? "现行关闭：该群新人进群不发欢迎。打开后按欢迎文案发送。"
                        : "新人进群发欢迎文案。"
                    }
                    checked={Boolean(config[welcomeKey])}
                    onChange={(v) => updateConfig(welcomeKey, v)}
                  />
                  <ToggleField
                    label={`${g.name}退群通知开关`}
                    desc={
                      g.id === "qingqi2"
                        ? "现行暂停：该群有人退群不发送别。打开后按退群文案发送。"
                        : "有人退群发退群文案。"
                    }
                    checked={Boolean(config[farewellKey])}
                    onChange={(v) => updateConfig(farewellKey, v)}
                  />
                </div>
              );
            })}
          </div>
          {saveBar}
        </Card>
      </div>
    );
  } else if (page === "cold") {
    content = (
      <div className="space-y-4">
        <Card title="冷场抛话题" hint="四个群都覆盖">
          <div className="flex flex-wrap gap-1.5">
            <Badge tone={config.coldTopicEnabled ? "ok" : "off"}>
              {config.coldTopicEnabled ? "已开启" : "已关闭"}
            </Badge>
            <Badge tone="info">冷场 &gt; {control.coldTopic.quietHours} 小时</Badge>
            <Badge tone="info">{control.coldTopic.windowLabel}</Badge>
            <Badge tone="info">每群每天最多 {control.coldTopic.dailyPerGroup} 次</Badge>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-[var(--dim)]">{control.coldTopic.note}</p>
          <div className="mt-2 divide-y divide-[var(--border)]">
            <ToggleField
              label="冷场话题开关"
              desc="打开后，群里冷场超过 2 小时且在 07:00–23:00 时主动抛话题暖场，每群每天最多 1 次。"
              checked={config.coldTopicEnabled}
              onChange={(v) => updateConfig("coldTopicEnabled", v)}
            />
          </div>
          {saveBar}
        </Card>
        <Card title="各群冷场状态" hint={`快照 ${control.snapshotAt}`}>
          <ul className="divide-y divide-[var(--border)]">
            {control.groups.map((g) => (
              <li key={g.id} className="flex flex-wrap items-center gap-2 py-3">
                <span className="min-w-0 flex-1 text-sm font-medium">{g.name}</span>
                <Badge tone={config.coldTopicEnabled ? "ok" : "off"}>
                  冷场话题{config.coldTopicEnabled ? "开" : "关"}
                </Badge>
                <span className="text-xs tabular-nums text-[var(--dim)]">
                  冷场 &gt;{control.coldTopic.quietHours}h · {control.coldTopic.windowLabel} · ≤
                  {control.coldTopic.dailyPerGroup} 次/天
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    );
  } else if (page === "plugins") {
    const pendingSync = PLUGINS.filter(
      (pl) => serverConfig && config[pl.key] !== serverConfig[pl.key],
    );
    const pluginStateLabel = (pl: (typeof PLUGINS)[number], on: boolean) =>
      pl.replica ? (on ? "已开启" : "未开启") : on ? "运行中" : "已暂停";
    const renderPluginCard = (pl: (typeof PLUGINS)[number]) => {
      const Icon = pl.icon;
      const on = config[pl.key];
      const changed = serverConfig ? on !== serverConfig[pl.key] : false;
      return (
        <div
          key={pl.key}
          className="flex flex-col rounded-2xl bg-[var(--bg)] p-4 ring-1 ring-[var(--border)]"
        >
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--surface-alt)]">
              <Icon size={18} className="text-[var(--accent-dark)]" aria-hidden />
            </span>
            <h3 className="min-w-0 flex-1 truncate text-sm font-bold">{pl.name}</h3>
            <Badge tone={on ? "ok" : "off"}>{pluginStateLabel(pl, on)}</Badge>
            {changed ? <Badge tone="warn">待同步</Badge> : null}
          </div>
          <p className="mt-2.5 text-sm leading-relaxed">{pl.desc}</p>
          <p className="mt-1 flex-1 text-xs leading-relaxed text-[var(--dim)]">{pl.detail}</p>
          <div className="mt-2 border-t border-[var(--border)]">
            <ToggleField
              label={`${pl.name}插件开关`}
              checked={on}
              onChange={(v) => updateConfig(pl.key, v)}
            />
          </div>
        </div>
      );
    };
    content = (
      <div className="space-y-4">
        <Card
          title="插件管理"
          hint={`开启 ${PLUGINS.filter((pl) => config[pl.key]).length} / ${PLUGINS.length} · 开关变更记入待同步清单`}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            {PLUGINS.filter((pl) => !pl.replica).map(renderPluginCard)}
          </div>
          <div className="mb-1 mt-6 flex flex-wrap items-baseline gap-2">
            <h3 className="text-sm font-bold">AstrBot 复刻插件</h3>
            <span className="text-xs text-[var(--dim)]">
              共 {PLUGINS.filter((pl) => pl.replica).length} 个复刻功能，已按用途整合分组；角色自拍已开启，其余默认关闭，你自己开启；保存并同步后生效
            </span>
          </div>
          {REPLICA_GROUPS.map((group) => {
            const groupPlugins = PLUGINS.filter((pl) => pl.replica && pl.group === group);
            if (groupPlugins.length === 0) return null;
            return (
              <div key={group}>
                <div className="mb-3 mt-5 flex flex-wrap items-baseline gap-2">
                  <h4 className="text-sm font-bold text-[var(--accent-dark)]">{group}</h4>
                  <span className="text-xs tabular-nums text-[var(--dim)]">
                    已开启 {groupPlugins.filter((pl) => config[pl.key]).length} / {groupPlugins.length}
                  </span>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {groupPlugins.map(renderPluginCard)}
                </div>
              </div>
            );
          })}
          {pendingSync.length > 0 ? (
            <div
              className="mt-4 rounded-2xl bg-amber-50 p-4 text-sm leading-relaxed text-amber-900"
              aria-live="polite"
            >
              <p className="font-bold">待同步清单（{pendingSync.length} 项，尚未同步到 relay 配置）</p>
              <ul className="mt-1.5 list-inside list-disc">
                {pendingSync.map((pl) => (
                  <li key={pl.key}>
                    {pl.name}：{pluginStateLabel(pl, Boolean(serverConfig?.[pl.key]))} →{" "}
                    {pluginStateLabel(pl, config[pl.key])}
                  </li>
                ))}
              </ul>
              <p className="mt-1.5 text-xs">
                点下方「保存配置」先保存在空间内，再告诉Muse把清单同步到 relay 配置，同步后机器人才按新开关运行。
              </p>
            </div>
          ) : null}
          {saveBar}
        </Card>
      </div>
    );
  } else if (page === "keys") {
    type FastModelId = ControlConfigValues["fastChatPrimaryModel"];
    // 主/备不能选同一个：把备模型设为主（或反过来）时自动互换避开同款。
    const setFastPrimary = (id: string) => {
      if (config.fastChatBackupModel === id) {
        updateConfig("fastChatBackupModel", config.fastChatPrimaryModel);
      }
      updateConfig("fastChatPrimaryModel", id as FastModelId);
    };
    const setFastBackup = (id: string) => {
      if (config.fastChatPrimaryModel === id) {
        updateConfig("fastChatPrimaryModel", config.fastChatBackupModel);
      }
      updateConfig("fastChatBackupModel", id as FastModelId);
    };
    const fastPendingSync: { label: string; from: string; to: string }[] = [];
    if (serverConfig) {
      if (config.fastChatEnabled !== serverConfig.fastChatEnabled) {
        fastPendingSync.push({
          label: "快模型闲聊总开关",
          from: serverConfig.fastChatEnabled ? "开" : "关",
          to: config.fastChatEnabled ? "开" : "关",
        });
      }
      if (config.fastChatPrimaryModel !== serverConfig.fastChatPrimaryModel) {
        fastPendingSync.push({
          label: "主模型",
          from: serverConfig.fastChatPrimaryModel,
          to: config.fastChatPrimaryModel,
        });
      }
      if (config.fastChatBackupModel !== serverConfig.fastChatBackupModel) {
        fastPendingSync.push({
          label: "备模型",
          from: serverConfig.fastChatBackupModel,
          to: config.fastChatBackupModel,
        });
      }
    }
    content = (
      <div className="space-y-4">
        <Card
          title="快模型闲聊"
          hint={`${control.fastChat.checkedAt} · 群闲聊约 2 秒回，难题回 Muse 大脑`}
        >
          <div className="flex flex-wrap gap-1.5">
            <Badge tone={config.fastChatEnabled ? "ok" : "off"}>
              {config.fastChatEnabled ? "已开启" : "已关闭"}
            </Badge>
            <Badge tone="info">主 {config.fastChatPrimaryModel}</Badge>
            <Badge tone="info">备 {config.fastChatBackupModel}</Badge>
          </div>
          <div className="mt-2 divide-y divide-[var(--border)]">
            <ToggleField
              label="快模型闲聊总开关"
              desc="开着时群闲聊、@ 闲聊和别人私聊由快模型秒回，难题、反馈、工具包仍归 Muse；关掉后群闲聊回 Muse 大脑（30–60 秒）。和插件页「快模型闲聊」卡是同一个开关。"
              checked={config.fastChatEnabled}
              onChange={(v) => updateConfig("fastChatEnabled", v)}
            />
          </div>
          <p className="flex items-start gap-2 pt-2 text-xs leading-relaxed text-[var(--dim)]">
            <KeyRound size={14} className="mt-0.5 shrink-0" aria-hidden />
            Key 只在 relay 运行时配置里：面板不显示 Key 值、不存 Key、也没有输入 Key 的框，这里只看连接状态和选模型。
          </p>
        </Card>

        <Card title="连接状态" hint="智谱主用，硅基流动未连接备用">
          <ul className="divide-y divide-[var(--border)]">
            {control.fastChat.providers.map((provider) => (
              <li key={provider.id} className="py-3 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <h3 className="text-sm font-bold">{provider.name}</h3>
                  <Badge tone={provider.connected ? "ok" : "warn"}>
                    {provider.statusLabel}
                  </Badge>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[var(--dim)]">{provider.note}</p>
              </li>
            ))}
          </ul>
        </Card>

        <Card
          title="主 / 备模型"
          hint="主模型先回，主模型挂了自动切备模型；主备不能选同一个"
        >
          <ul className="space-y-3">
            {control.fastChat.models.map((model) => {
              const isPrimary = config.fastChatPrimaryModel === model.id;
              const isBackup = config.fastChatBackupModel === model.id;
              return (
                <li
                  key={model.id}
                  className={`rounded-2xl bg-[var(--bg)] p-4 ring-1 ring-[var(--border)] ${
                    model.selectable ? "" : "opacity-60"
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h3 className="min-w-0 break-all text-sm font-bold">{model.id}</h3>
                    <Badge tone={model.selectable ? "info" : "warn"}>{model.provider}</Badge>
                    <Badge tone="info">{model.latencyLabel}</Badge>
                    {isPrimary ? <Badge tone="ok">主模型</Badge> : null}
                    {isBackup ? <Badge tone="ok">备模型</Badge> : null}
                    {!model.selectable ? <Badge tone="warn">暂不可选</Badge> : null}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--dim)]">{model.note}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={!model.selectable || isPrimary}
                      onClick={() => setFastPrimary(model.id)}
                      aria-label={`把 ${model.id} 设为主模型`}
                      aria-pressed={isPrimary}
                      className={`min-h-11 rounded-xl px-4 text-sm font-semibold active:opacity-70 disabled:opacity-40 ${
                        isPrimary
                          ? "bg-[var(--accent)] text-[var(--on-accent)]"
                          : "bg-[var(--surface-alt)] text-[var(--accent-dark)]"
                      }`}
                    >
                      {isPrimary ? "当前主模型" : "设为主模型"}
                    </button>
                    <button
                      type="button"
                      disabled={!model.selectable || isBackup}
                      onClick={() => setFastBackup(model.id)}
                      aria-label={`把 ${model.id} 设为备模型`}
                      aria-pressed={isBackup}
                      className={`min-h-11 rounded-xl px-4 text-sm font-semibold active:opacity-70 disabled:opacity-40 ${
                        isBackup
                          ? "bg-[var(--accent)] text-[var(--on-accent)]"
                          : "bg-[var(--surface-alt)] text-[var(--accent-dark)]"
                      }`}
                    >
                      {isBackup ? "当前备模型" : "设为备模型"}
                    </button>
                  </div>
                  {!model.selectable ? (
                    <p className="mt-2 text-xs leading-relaxed text-[var(--dim)]">
                      暂不可选，接入后才能选为主/备。
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-xs leading-relaxed text-[var(--dim)]">
            选主模型时如果和当前备模型撞了，会自动把原主模型换成备模型，主备永远不同款。
          </p>
          {fastPendingSync.length > 0 ? (
            <div
              className="mt-4 rounded-2xl bg-amber-50 p-4 text-sm leading-relaxed text-amber-900"
              aria-live="polite"
            >
              <p className="font-bold">
                待同步清单（快模型 {fastPendingSync.length} 项，尚未同步到 relay fast_chat.json）
              </p>
              <ul className="mt-1.5 list-inside list-disc">
                {fastPendingSync.map((item) => (
                  <li key={item.label} className="break-all">
                    {item.label}：{item.from} → {item.to}
                  </li>
                ))}
              </ul>
              <p className="mt-1.5 text-xs">
                点下方「保存配置」先保存在空间内，再告诉Muse同步到 relay fast_chat.json，同步后机器人才按新开关/主备运行，同步前仍按旧配置。
              </p>
            </div>
          ) : (
            <p className="mt-4 rounded-2xl bg-[var(--surface-alt)] p-4 text-xs leading-relaxed text-[var(--dim)]">
              当前已保存：总开关{config.fastChatEnabled ? "开" : "关"}，主 {config.fastChatPrimaryModel}，
              备 {config.fastChatBackupModel}。改完点「保存配置」进入待同步清单，告诉Muse同步到 relay
              fast_chat.json 后才生效（和其它开关一样）。
            </p>
          )}
          {saveBar}
        </Card>
      </div>
    );
  } else if (page === "memory") {
    content = <MemoryModule data={data.memoryModule} onBack={() => setPage("overview")} />;
  } else if (page === "feedback") {
    content = <GroupFeedbackModule data={data.groupFeedback} onBack={() => setPage("overview")} />;
  } else if (page === "logs") {
    content = <LogsPage control={control} />;
  } else if (page === "stats") {
    content = (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard icon={MessagesSquare} value={`${control.processedMessages}`} label="已处理消息" sub={`快照 ${control.snapshotAt}`} />
          <InboxStatCard control={control} />
          <StatCard icon={Dices} value={`${diceRollsTotal}`} label="骰子已掷" sub="示例群A掷 5 没中 · 示例群B已中 2 次 · 示例群 掷 1 没中" />
          <StatCard icon={UsersRound} value={`${control.groups.length}`} label="所在群" sub="示例群 / 测试 / 示例群A / 示例群B" />
          <StatCard icon={Brain} value={`${data.memoryModule.entries.length}`} label="记忆条目" sub={`生效中 ${memoryActive} 条`} />
          <StatCard
            icon={ClipboardList}
            value={`${data.groupFeedback.entries.length}`}
            label="反馈条目"
            sub={`示例问题库 · 已解决 ${feedbackResolved} 条`}
          />
          <StatCard icon={Sparkles} value={`${data.features.length}`} label="可用技能" sub="技能页可搜索筛选" />
          <StatCard icon={Wallet} value={`${trialDaysLeft} 天`} label="服务器试用剩余" sub={`${trial.expiresAt} 到期`} />
        </div>

        <Card title="各群骰子掷次与下次概率" hint="没中 +10% · 中了重置 · 下次概率在骰子页可调">
          <div className="grid gap-3 sm:grid-cols-2">
            {control.groups.map((g) => (
              <GroupDiceCard
                key={g.id}
                group={g}
                savedNextPercent={control.config[DICE_NEXT_KEYS[g.id] ?? "diceNext示例群Percent"]}
                diceStepPercent={control.ghost.diceStepPercent}
              />
            ))}
          </div>
        </Card>

        <Card title="普通回复语音 / 文字比例" hint="链接类回复只发文字，不计入比例">
          <div className="flex h-4 overflow-hidden rounded-full bg-[var(--surface-alt)]" aria-hidden>
            <div className="h-full bg-[var(--accent)] transition-all" style={{ width: `${voicePercent}%` }} />
          </div>
          <div className="mt-1.5 flex items-center justify-between text-xs font-semibold tabular-nums">
            <span className="text-[var(--accent-dark)]">语音 {voicePercent}%</span>
            <span className="text-[var(--dim)]">文字 {100 - voicePercent}%</span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[var(--dim)]">
            现行文字 {100 - voicePercent}% / 语音 {voicePercent}%，在「幽灵接话骰子」页的聊天约束里可调。
          </p>
        </Card>

        <Card title="链接解析规则" hint="抖音 / B站同一套">
          <ol className="space-y-2">
            {control.linkParseSteps.map((step, i) => (
              <li key={step} className="flex gap-2.5 text-sm leading-relaxed text-[var(--dim)]">
                <span className="flex h-5 w-5 shrink-0 translate-y-0.5 items-center justify-center rounded-full bg-[var(--accent)] text-xs font-bold text-[var(--on-accent)]">
                  {i + 1}
                </span>
                <span className="min-w-0 flex-1">{step}</span>
              </li>
            ))}
          </ol>
        </Card>
      </div>
    );
  } else {
    content = (
      <div className="space-y-4">
        <Card title="技能清单" hint="按聊天 / 娱乐 / 创作 / 工具 / 管理筛选，点复制粘到 QQ 就能用">
          <label className="relative block">
            <Search
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--dim)]"
              aria-hidden
            />
            <input
              type="search"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="搜技能，比如：唱歌、链接、禁言、好友"
              aria-label="搜索技能"
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] py-2.5 pl-10 pr-4 text-sm outline-none placeholder:text-[var(--dim)] focus:border-[var(--accent)]"
            />
          </label>
          <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="按分类筛选技能">
            {FILTERS.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                aria-pressed={filter === f}
                className={
                  filter === f
                    ? "rounded-full bg-[var(--accent)] px-4 py-1.5 text-sm font-semibold text-[var(--on-accent)]"
                    : "rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-1.5 text-sm text-[var(--dim)]"
                }
              >
                {f}
              </button>
            ))}
          </div>
          {features.length === 0 ? (
            <p className="mt-6 rounded-2xl bg-[var(--bg)] px-4 py-8 text-center text-sm text-[var(--dim)]">
              没找到这个技能，换个词试试。
            </p>
          ) : (
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {features.map((f) => {
                const Icon = FEATURE_ICONS[f.id] ?? Puzzle;
                return (
                  <li
                    key={f.id}
                    className="cv-auto flex flex-col rounded-2xl bg-[var(--bg)] p-4 ring-1 ring-[var(--border)]"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--surface-alt)]">
                        <Icon size={20} className="text-[var(--accent-dark)]" aria-hidden />
                      </span>
                      <h3 className="flex-1 text-base font-bold">{f.name}</h3>
                      <span className="flex shrink-0 flex-col items-end gap-1">
                        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${CATEGORY_STYLE[f.category]}`}>
                          {f.category}
                        </span>
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                          已启用
                        </span>
                      </span>
                    </div>
                    <p className="mt-2 flex-1 text-sm leading-relaxed text-[var(--dim)]">{f.desc}</p>
                    <p className="mt-2 text-xs text-[var(--dim)]">
                      触发：<span className="font-medium text-[var(--text)]">{f.trigger}</span>
                    </p>
                    <div className="mt-3 flex items-center gap-2 rounded-2xl bg-[var(--surface)] py-1.5 pl-3.5 pr-1.5 ring-1 ring-[var(--border)]">
                      <code className="min-w-0 flex-1 break-all text-sm leading-snug">{f.example}</code>
                      <CopyExample text={f.example} label={f.name} />
                    </div>
                    {f.id === "long-memory" ? (
                      <button
                        type="button"
                        onClick={() => setPage("memory")}
                        className="mt-3 inline-flex min-h-11 items-center justify-center gap-0.5 rounded-xl bg-[var(--surface-alt)] px-4 text-sm font-semibold text-[var(--accent-dark)] active:opacity-70"
                      >
                        打开记忆页
                        <ChevronRight size={16} aria-hidden />
                      </button>
                    ) : null}
                    {f.id === "group-feedback-daily" ? (
                      <button
                        type="button"
                        onClick={() => setPage("feedback")}
                        className="mt-3 inline-flex min-h-11 items-center justify-center gap-0.5 rounded-xl bg-[var(--surface-alt)] px-4 text-sm font-semibold text-[var(--accent-dark)] active:opacity-70"
                      >
                        打开反馈页
                        <ChevronRight size={16} aria-hidden />
                      </button>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card title="使用方式" hint="触发方式速查">
          <ol className="divide-y divide-[var(--border)]">
            {data.triggers.map((t, i) => (
              <li key={t.title} className="flex gap-3 py-3.5 first:pt-0 last:pb-0">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-sm font-bold text-[var(--on-accent)]">
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="flex items-center gap-1.5 text-base font-bold">
                    <BookOpenText size={15} className="text-[var(--accent-dark)]" aria-hidden />
                    {t.title}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{t.desc}</p>
                  <div className="mt-2.5 flex items-center gap-2 rounded-2xl bg-[var(--bg)] py-1.5 pl-3.5 pr-1.5 ring-1 ring-[var(--border)]">
                    <code className="min-w-0 flex-1 break-all text-sm leading-snug">{t.example}</code>
                    <CopyExample text={t.example} label={t.title} />
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </Card>

        <Card title="规则清单" hint={`${data.rules.length} 条 · 群聊、回复、记忆、定时行为`}>
          <ol className="divide-y divide-[var(--border)]">
            {data.rules.map((rule, i) => (
              <li key={rule.title} className="flex gap-3 py-3.5 first:pt-0 last:pb-0">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-sm font-bold text-[var(--on-accent)]">
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="text-base font-bold">{rule.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{rule.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </Card>
      </div>
    );
  }

  return shell(
    <>
      {pageHeader}
      {content}
      <footer className="mt-8 text-center text-xs text-[var(--dim)]">
        OneBot 控制面 · 快照 {control.snapshotAt} · 开关滑杆保存后需同步到机器人配置才生效（尚未同步）
      </footer>
    </>,
  );
}
