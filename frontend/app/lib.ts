// ALL DATA IS SYNTHETIC — this is a method demonstration.
import { getLang } from "./lang";

const ja = () => getLang() === "ja";

// Corridor order: Tokyo gateway -> JR transfer -> Fuji Five Lakes hub, with Gotemba / Yamanaka as a bus branch.
export const LOCATIONS = [
  { id: "shinjuku", name: "Shinjuku Expressway Bus Terminal", short: "Shinjuku", role: "Highway bus gateway" },
  { id: "otsuki", name: "Otsuki Station", short: "Otsuki", role: "JR transfer" },
  { id: "kawaguchiko", name: "Kawaguchiko Station", short: "Kawaguchiko", role: "Fuji Five Lakes hub" },
  { id: "gotemba", name: "Gotemba / Lake Yamanaka", short: "Gotemba / Yamanaka", role: "Shizuoka-side branch" },
] as const;
// Group Impact is driven by arrivals at this hub.
export const ARRIVAL_HUB: LocationId = "kawaguchiko";
export type LocationId = (typeof LOCATIONS)[number]["id"];

export type Forecast = {
  location: LocationId;
  location_name: string;
  today: string;
  daily_capacity: number;
  hourly: { timestamp: string; forecast: number }[];
  daily: {
    date: string;
    weekday: string;
    total_riders: number;
    capacity_used_pct: number;
    nationality_mix_pct: Record<string, number>;
    holidays: Record<string, string>;
    season: string | null;
  }[];
};

export type Actuals = {
  location: LocationId;
  hourly: { timestamp: string; riders: number }[];
  daily: { date: string; total_riders: number; nationality_mix_pct: Record<string, number> }[];
};

export type Surge = {
  date: string;
  weekday: string;
  region: string;
  countries: string[];
  locations: string[];
  ratio_min: number;
  ratio_max: number;
  expected_riders: number;
  extra_riders: number;
  holiday: string;
  services: string;
};

export type Briefing = {
  date: string;
  source: "gemini" | "template";
  note: string | null;
  text: string;
  facts: {
    today_total_riders: number;
    today_mix_pct: Record<string, number>;
    surges: Surge[];
    prepare: { hub: string; actions: string[] }[]; // per-hub stand-up checklist, built from the facts
  };
};

export type Cascade = {
  today: string;
  days: {
    date: string;
    weekday: string;
    arrival_hub: string;
    transport_total: number;
    transport_capacity: number;
    daytime_rain_mm: number;
    rainy_low_visibility: boolean;
    segments: {
      id: string; name: string; volume: number; unit: string; capacity: number; capacity_pct: number; weather_factor: number;
    }[];
  }[];
};

export type ChatReply = {
  answer: string;
  sql: string[];
  tool_calls: { tool: string; ok: boolean; error: string | null }[];
};

// The API's error details are English; in Japanese the message is chosen from the status code instead.
const JA_ERRORS: Record<number, string> = {
  400: "リクエストの内容が正しくありません。",
  404: "データが見つかりませんでした。",
  429: "AIの無料枠の利用上限に達しました。1分ほどしてから再度お試しください。",
  502: "AIサービスでエラーが発生しました。しばらくしてから再度お試しください。",
  503: "AIモデルが混み合っているか、利用できません。1分ほどしてから再度お試しください。ダッシュボード、ブリーフィング、グループへの影響は引き続き利用できます。",
  504: "AIが時間内に応答しませんでした。1分ほどしてから再度お試しください。",
};

export async function getJSON<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, init);
  } catch {
    throw new Error(ja() ? "TransitPulse APIから応答がありません。" : "The TransitPulse API did not respond.");
  }
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    if (ja()) {
      throw new Error(JA_ERRORS[res.status] ?? (res.status >= 500
        ? "TransitPulse APIが起動していないか、エラーが発生しました。"
        : `リクエストに失敗しました（${res.status}）。`));
    }
    if (body && typeof body.detail === "string") throw new Error(body.detail);
    throw new Error(res.status >= 500 ? "The TransitPulse API is not running or returned an error." : `Request failed (${res.status}).`);
  }
  return body as T;
}

// Visitor mix: every named group keeps its own color; anything else folds into "Other".
export const MIX_KEYS = ["JP", "TW", "KR", "CN", "US", "EU", "rest"] as const;
export type MixKey = (typeof MIX_KEYS)[number];
const MIX_LABELS: Record<MixKey, string> = {
  JP: "Japan (Domestic)", TW: "Taiwan", KR: "South Korea", CN: "China",
  US: "United States", EU: "Europe", rest: "Other",
};
const MIX_LABELS_JA: Record<MixKey, string> = {
  JP: "日本（国内）", TW: "台湾", KR: "韓国", CN: "中国", US: "アメリカ", EU: "ヨーロッパ", rest: "その他",
};
export const mixLabel = (k: MixKey) => (ja() ? MIX_LABELS_JA : MIX_LABELS)[k];
const PROFILE_NAME_TO_CODE: Record<string, string> = {
  "Japan (Domestic)": "JP", Taiwan: "TW", "South Korea": "KR", China: "CN", "United States": "US", Europe: "EU",
};

export function foldMix(mix: Record<string, number>, byName = false): Record<MixKey, number> {
  const out = Object.fromEntries(MIX_KEYS.map((k) => [k, 0])) as Record<MixKey, number>;
  for (const [key, value] of Object.entries(mix)) {
    const code = byName ? PROFILE_NAME_TO_CODE[key] : key;
    out[(MIX_KEYS as readonly string[]).includes(code) ? (code as MixKey) : "rest"] += value;
  }
  return out;
}

const COUNTRY_NAMES: Record<string, string> = {
  JP: "Japan", TW: "Taiwan", KR: "South Korea", CN: "China", US: "United States", EU: "Europe",
  OTHER: "Other countries",
};
const COUNTRY_NAMES_JA: Record<string, string> = {
  JP: "日本", TW: "台湾", KR: "韓国", CN: "中国", US: "アメリカ", EU: "ヨーロッパ", OTHER: "その他の国",
};
export const countryName = (code: string) => (ja() ? COUNTRY_NAMES_JA : COUNTRY_NAMES)[code] ?? code;

export function mostCommon(values: string[]): string | undefined {
  const counts = new Map<string, number>();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
}

export type Status = "over" | "busy" | "normal" | "quiet";
// One meaning per colour: red = over, amber = busy, neutral = normal, outline = quiet. Weather has its own blue.
export const STATUS_TONE: Record<Status, string> = {
  over: "bg-critical-wash text-critical",
  busy: "bg-busy-wash text-busy",
  normal: "bg-sunken text-ink-2",
  quiet: "border border-line text-muted",
};
export const STATUS_BAR: Record<Status, string> = {
  over: "bg-critical", busy: "bg-busy", normal: "bg-accent", quiet: "bg-accent/50",
};

const SEGMENT_SHORT: Record<string, string> = {
  loop_bus: "Loop bus", theme_park: "Fuji-Q Highland", ropeway: "Panoramic Ropeway", hotel: "Hotels & SADEN sauna",
  retail: "Station retail & F&B",
};
const SEGMENT_SHORT_JA: Record<string, string> = {
  loop_bus: "周遊バス", theme_park: "富士急ハイランド", ropeway: "パノラマロープウェイ", hotel: "ホテル・サ電サウナ",
  retail: "駅の物販・飲食",
};
export const segmentShort = (id: string) => (ja() ? SEGMENT_SHORT_JA : SEGMENT_SHORT)[id] ?? id;

// How loaded each forecast day is. focusDay uses the same rule as the briefing (backend/agent/briefing.py:
// focus_day): most hubs + group businesses over their limit, then the highest load.
export type DayLoad = {
  date: string; weekday: string; rainy: boolean; rainMm: number;
  hubsOver: { name: string; pct: number }[];
  bizOver: { id: string; pct: number }[];
  peak: number;
};
export function dayLoads(forecasts: Forecast[], cascade: Cascade): DayLoad[] {
  return cascade.days.map((c) => {
    const hubs = forecasts.map((f) => ({ name: f.location_name, pct: f.daily.find((d) => d.date === c.date)?.capacity_used_pct ?? 0 }));
    return {
      date: c.date, weekday: c.weekday, rainy: c.rainy_low_visibility, rainMm: c.daytime_rain_mm,
      hubsOver: hubs.filter((h) => h.pct >= 100),
      bizOver: c.segments.filter((s) => s.capacity_pct >= 100).map((s) => ({ id: s.id, pct: s.capacity_pct })),
      peak: Math.max(...hubs.map((h) => h.pct), ...c.segments.map((s) => s.capacity_pct)),
    };
  });
}
const pressure = (d: DayLoad) => d.hubsOver.length + d.bizOver.length;
export const bySeverity = (a: DayLoad, b: DayLoad) => pressure(b) - pressure(a) || b.peak - a.peak;
export const focusDay = (loads: DayLoad[]) => [...loads].sort(bySeverity)[0];
// "Needs attention" order: a day that needs a different plan (rain, low visibility) comes before days that are
// merely over their limits; within each group, most limits broken first.
export const byActionNeeded = (a: DayLoad, b: DayLoad) => Number(b.rainy) - Number(a.rainy) || bySeverity(a, b);
export const problemCount = pressure;

export function listJoin(items: string[]) {
  if (items.length <= 1) return items[0] ?? "";
  if (ja()) return items.join("、");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}
const STATUS_LABEL: Record<Status, string> = { over: "Over limit", busy: "Busy", normal: "Normal", quiet: "Quiet" };
const STATUS_LABEL_JA: Record<Status, string> = { over: "上限超過", busy: "混雑", normal: "通常", quiet: "閑散" };
export function capacityStatus(pct: number): { status: Status; label: string } {
  const status: Status = pct >= 100 ? "over" : pct >= 80 ? "busy" : pct >= 50 ? "normal" : "quiet";
  return { status, label: (ja() ? STATUS_LABEL_JA : STATUS_LABEL)[status] };
}

// Chart colors (mix palette validated with dataviz validate_palette.js on #fbf9f4).
export const CHART = {
  mix: { JP: "#2a78d6", TW: "#eb6834", KR: "#1baf7a", CN: "#eda100", US: "#e87ba4", EU: "#6250d6", rest: "#a9b0b4" },
  forecast: "#1d4a57", actual: "#8a8f8c", grid: "#e6e0d3", axis: "#cfc7b6", muted: "#5f686b", surface: "#fbf9f4",
};
export const CRITICAL = "#b3362e"; // same as --critical

const utc = (iso: string) => new Date(`${iso}T00:00:00Z`);
export const addDays = (iso: string, n: number) => new Date(utc(iso).getTime() + n * 86_400_000).toISOString().slice(0, 10);
const JA_WEEKDAY = ["日", "月", "火", "水", "木", "金", "土"];
// "Sat 16 Aug" / "8月16日(土)"
export const fmtDay = (iso: string) => {
  const d = utc(iso);
  if (ja()) return `${d.getUTCMonth() + 1}月${d.getUTCDate()}日(${JA_WEEKDAY[d.getUTCDay()]})`;
  return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
};
// "Saturday 16 August" / "8月16日（土）"
export const fmtDayLong = (iso: string) => {
  const d = utc(iso);
  if (ja()) return `${d.getUTCMonth() + 1}月${d.getUTCDate()}日（${JA_WEEKDAY[d.getUTCDay()]}）`;
  const part = (o: Intl.DateTimeFormatOptions) => d.toLocaleDateString("en-GB", { ...o, timeZone: "UTC" });
  return `${part({ weekday: "long" })} ${d.getUTCDate()} ${part({ month: "long" })}`;
};
// "Saturday 16 August 2025" / "2025年8月16日（土）"
export const fmtLongDate = (iso: string) =>
  ja() ? `${utc(iso).getUTCFullYear()}年${fmtDayLong(iso)}` : `${fmtDayLong(iso)} ${utc(iso).getUTCFullYear()}`;
// "the United States", but "Taiwan"; Japanese has no article
export const countryWithArticle = (name: string) => (!ja() && /^United/.test(name) ? `the ${name}` : name);
export const fmt = (n: number) => Math.round(n).toLocaleString("en-US");

export const panel = "rounded-xl glass";
export const disclosure =
  "w-fit cursor-pointer rounded text-sm font-semibold text-accent underline decoration-line underline-offset-4 outline-none hover:decoration-accent focus-visible:ring-2 focus-visible:ring-accent";
