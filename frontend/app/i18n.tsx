"use client";

// English / Japanese UI. Every visible string comes from `en` or `ja` below (same keys, enforced by the
// Messages type), and every name the API sends (hubs, businesses, holidays...) goes through tr().
// The backend keeps the same Japanese names in backend/agent/japanese.py.

import { createContext, useContext, useEffect, useState } from "react";
import { Lang, setCurrentLang } from "./lang";

export type { Lang };

// ---------- names that arrive from the API ----------
const NAMES_JA: Record<string, string> = {
  // hubs
  "Shinjuku Expressway Bus Terminal": "バスタ新宿",
  "Otsuki Station": "大月駅",
  "Kawaguchiko Station": "河口湖駅",
  "Gotemba / Lake Yamanaka": "御殿場・山中湖",
  // group businesses
  "Fujigoko Loop Bus": "富士五湖エリア周遊バス",
  "Fuji-Q Highland (San-X Paradise & Q-STAGE)": "富士急ハイランド（サンエックス パラダイス・Q-STAGE）",
  "Mt. Fuji Panoramic Ropeway": "富士山パノラマロープウェイ",
  "Hotels & SADEN Sauna (Hotel Mt. Fuji Vignette Collection)": "ホテル・サ電サウナ（ホテルマウント富士 ヴィニェット コレクション）",
  "Station & Shimoyoshida Retail / F&B": "駅・下吉田の物販／飲食",
  // travel peaks and season
  "Golden Week": "ゴールデンウィーク",
  "Obon Holiday": "お盆休み",
  "New Year (Shōgatsu)": "正月",
  "Lunar New Year": "旧正月（春節）",
  "Mt. Fuji Climbing Season": "富士山登山シーズン",
  // visitor groups (nationality profile names)
  "Japan (Domestic)": "日本（国内）",
  Taiwan: "台湾",
  "South Korea": "韓国",
  China: "中国",
  "United States": "アメリカ",
  Europe: "ヨーロッパ",
  Other: "その他",
  // services recommended on a visitor surge (nationality_profiles.preferred_services and the briefing)
  "Extra Fujigoko loop bus departures, IC card (Suica/PASMO) gate flow support, Driver shift & fleet load balancing":
    "富士五湖エリア周遊バスの増便、交通系IC（Suica/PASMO）改札の流れの補助、乗務員シフトと車両配置の調整",
  "Multilingual staff (EN/ZH/KO) at Kawaguchiko & Otsuki, Alipay/WeChat Pay & contactless card readiness, Fujiyama Connect highway bus web booking guidance":
    "河口湖駅・大月駅に多言語スタッフ（英語・中国語・韓国語）を配置、Alipay/WeChat Payとタッチ決済の準備、FUJIYAMA CONNECTの高速バスWeb予約案内",
  "Multilingual staff (ZH) at Kawaguchiko & Otsuki, Alipay/WeChat Pay & contactless card readiness, Fujiyama Connect highway bus web booking guidance":
    "河口湖駅・大月駅に多言語スタッフ（中国語）を配置、Alipay/WeChat Payとタッチ決済の準備、FUJIYAMA CONNECTの高速バスWeb予約案内",
  "Multilingual staff (KO) at Kawaguchiko & Otsuki, Alipay/WeChat Pay & contactless card readiness, Fujiyama Connect highway bus web booking guidance":
    "河口湖駅・大月駅に多言語スタッフ（韓国語）を配置、Alipay/WeChat Payとタッチ決済の準備、FUJIYAMA CONNECTの高速バスWeb予約案内",
  "Multilingual staff (EN) at Kawaguchiko & Otsuki, Alipay/WeChat Pay & contactless card readiness, Fujiyama Connect highway bus web booking guidance":
    "河口湖駅・大月駅に多言語スタッフ（英語）を配置、Alipay/WeChat Payとタッチ決済の準備、FUJIYAMA CONNECTの高速バスWeb予約案内",
  // data explorer: tables, columns and location keys
  Ridership: "乗降人数",
  "Hourly rider counts by location and nationality": "拠点・国籍別の1時間ごとの人数",
  Weather: "天候",
  "Hourly temperature and rainfall": "1時間ごとの気温と降水量",
  Holidays: "休日",
  "Public holidays by country": "国別の休日・旅行シーズン",
  "Nationality Profiles": "国籍プロファイル",
  "Visitor nationality profiles and service preferences": "来訪者の国籍別プロファイルと推奨サービス",
  "Capacity Limits": "上限人数",
  "Daily capacity per location": "拠点ごとの1日の上限人数",
  timestamp: "日時",
  location: "拠点",
  nationality: "国籍",
  riders: "人数",
  temperature_c: "気温（℃）",
  rain_mm: "降水量（mm）",
  date: "日付",
  country: "国",
  holiday_name: "休日名",
  name: "名称",
  base_share: "基本構成比（%）",
  holiday_multiplier: "休日倍率",
  seasonal_pattern: "月別係数",
  preferred_services: "推奨サービス",
  daily_capacity: "1日の上限人数",
  shinjuku: "バスタ新宿",
  otsuki: "大月",
  kawaguchiko: "河口湖",
  gotemba: "御殿場・山中湖",
};

const warned = new Set<string>();
function trFor(lang: Lang, s: string): string {
  if (lang === "en") return s;
  const hit = NAMES_JA[s];
  if (hit === undefined && !warned.has(s)) {
    warned.add(s);
    console.warn(`[i18n] no Japanese for "${s}"`);
  }
  return hit ?? s;
}

// ---------- UI text ----------
type Node = React.ReactNode;

const en = {
  // shared
  people: "people",
  langToggleLabel: "Language",
  sections: "Sections",
  nav: { week: "This week", briefing: "Briefing", group: "Group impact", forecast: "Forecast", ai: "Ask the AI", data: "Data" },
  corridor: "Fuji Kyuko corridor",
  footer: "Simulated operational dataset modeled on public Fuji Kyuko corridor structure — prototype demonstration.",
  scenarioTitle: "Future planning scenario",
  scenarioText: "Simulated August 2025 demand combined with planned and newer facilities. Some were not open in August 2025.",
  backToDashboard: "Back to the dashboard",
  dashboard: "Dashboard",
  tryAgain: "Try again",
  showTable: "Show the numbers as a table",
  // page
  loadingForecast: "Loading this week's forecast",
  forecastFailed: "The forecast could not be loaded",
  startBackend: "Start the backend from the backend folder, then reload this page:",
  exploreTitle: "Explore the forecast",
  exploreIntro: "Pick a hub and a day to see how busy it will be and who is coming.",
  // hero
  peak: (day: string) => `${day} is the week's peak`,
  nothingOver: "Nothing is over its limit this week",
  groupBusinesses: (n: number) => `${n} group ${n === 1 ? "business" : "businesses"}`,
  overLimit: (parts: string, plural: boolean) => `${parts} over ${plural ? "their" : "its"} limit`,
  peakSubline: (over: string, biz: string | null) => `${over.charAt(0).toUpperCase()}${over.slice(1)}${biz ? ` (${biz})` : ""}.`,
  planChange: (day: string) => ` ${day} needs a different plan: rain and low Mt. Fuji visibility.`,
  todayLine: (day: string, n: Node, last: string, season: string | null): Node => (
    <>Today, {day}: about {n} people across the four corridor hubs. Forecast to {last}{season ? ` · ${season}` : ""}.</>
  ),
  peopleToday: (cap: string) => `people expected today, limit ${cap}`,
  hubStatus: (label: string) => `Hub: ${label}`,
  bizOver: (n: number, total: number) => `Businesses: ${n} of ${total} over`,
  bizWithin: "Businesses: all within",
  attentionTitle: "Needs attention this week",
  attentionIntro: "Days that need a different plan come first, then the most limits broken. Select a day to open it below.",
  checkingBiz: "Checking the group businesses…",
  noneOver: "No hub or group business is expected over its limit this week.",
  rainHeadline: "rain and low Mt. Fuji visibility, a different plan",
  rainDetail: (mm: number, ropeway: number, over: string | null) =>
    `${mm} mm of daytime rain. Panoramic Ropeway falls to ${ropeway}% of its limit${over ? `; ${over} over` : ""}. ` +
    "Move ropeway and outdoor ride staff to the rain-friendly Fuji Hikosha and Senritsu Meikyu rides and the SADEN sauna, and promote rainy-day options on Fujiyama Connect.",
  hubOverDetail: (name: string, pct: number) => `${name} ${pct}% of its daily limit`,
  peakTag: "Peak",
  open: "Open",
  iconOver: "Over limit",
  iconRain: "Rain",
  surgesTitle: "Visitor surges",
  surgesChecking: "Checking for visitor surges…",
  surgesFailed: (e: string) => `Visitor surges could not be checked: ${e}`,
  surgesNone: "No visitor group is expected at 1.5 times its usual numbers or more.",
  surgeRegion: { Domestic: "domestic", Western: "Western", "East Asian": "East Asian", Other: "inbound" } as Record<string, string>,
  surgeTimes: (a: number, b: number) => (a === b ? `about ${a} times` : `${a} to ${b} times`),
  surgeHeadline: (times: string, group: string, day: string, holiday: string) =>
    `${times.charAt(0).toUpperCase()}${times.slice(1)} as many ${group} visitors as usual, ${day} (${holiday})`,
  everyHub: "every hub",
  surgeAt: (places: string) => `At ${places}.`,
  prepare: (services: string) => `Prepare: ${services}.`,
  samePrep: (day: string) => `Same preparations as ${day}.`,
  seeBusyDays: "See every busy day at each hub",
  // capacity table
  capNone: (pct: number) => `No location is expected above ${pct}% of its daily limit.`,
  capIntro: (pct: number) => `Days expected above ${pct}% of a location's daily limit, busiest first.`,
  capHead: { location: "Location", status: "Status", day: "Day", expected: "Expected", limit: "Daily limit", share: "Share of limit" },
  // briefing
  briefingTitle: "Morning briefing",
  briefingIntro: "What each hub should prepare, built from the forecast. The written detail is below it.",
  briefingFailed: (e: string) => `The briefing could not be loaded: ${e}`,
  loadingBriefing: "Loading the briefing",
  prepareTitle: "What to prepare",
  detail: "Week-over-week detail",
  detailByGemini: " (written by Gemini, numbers checked)",
  mixToday: "Today's visitors by home country, all four hubs",
  // group impact
  groupTitle: "One crowd, every business",
  groupIntro:
    "Visitors arriving at Kawaguchiko by highway bus and the Fujikyuko Line go on to the loop bus, Fuji-Q Highland, the Panoramic Ropeway, the hotels and SADEN sauna, and the station shops. How many reach each one depends on who is visiting (Tokyo day-trippers or overnight inbound travellers) and on the weather.",
  groupFailed: (e: string) => `Group impact could not be loaded: ${e}`,
  loadingGroup: "Loading group impact",
  dayTabs: "Day",
  today: "Today",
  tabOver: (n: number) => `${n} over`,
  tabWithin: "all within",
  tabPeak: " · peak",
  arriving: (day: string, hub: string) => `${day}: arriving at ${hub} by highway bus and the Fujikyuko Line`,
  bizOverCount: (n: number, total: number) => `${n} of ${total} businesses over their limit`,
  everyWithin: "Every business within its limit",
  rainBannerTitle: (mm: number) => `Rain and low Mt. Fuji visibility: ${mm} mm of daytime rain`,
  rainBannerBody:
    "The Panoramic Ropeway and Fuji-Q's outdoor rides drop, while the SADEN railcar sauna at Shimoyoshida, Hotel Mt. Fuji dining and day-use, and the station shops rise. Move staff to the rain-friendly Fuji Hikosha and Senritsu Meikyu rides, the sauna and the hotel, and promote rainy-day options on Fujiyama Connect.",
  unitExpected: (unit: string) => `${unit} expected`,
  ofCapacity: (pct: number, cap: string, unit: string) => `${pct}% of ${cap} ${unit}`,
  rainChip: (sign: string, pct: number) => `Rain ${sign}${pct}%`,
  groupFootnote:
    "Each business's share of arrivals depends on who is visiting: a Tokyo day-tripper rarely stays the night, an inbound traveller usually does. Conversion rates and limits are planning assumptions.",
  meterLabel: (label: string) => `${label}: share of its limit`,
  meterValue: (v: number, over: boolean) => `${v}% of its limit${over ? ", over the limit" : ""}`,
  // explorer
  hubGroup: "Hub",
  hubShort: { shinjuku: "Shinjuku", otsuki: "Otsuki", kawaguchiko: "Kawaguchiko", gotemba: "Gotemba / Yamanaka" } as Record<string, string>,
  hubRole: {
    shinjuku: "Highway bus gateway", otsuki: "JR transfer", kawaguchiko: "Fuji Five Lakes hub", gotemba: "Shizuoka-side branch",
  } as Record<string, string>,
  routeLegend: "Solid line: highway bus and Fujikyuko Line. Dashed: bus branch to the Shizuoka side.",
  weekTitle: "How busy each day will be",
  weekIntro: "Pick a day to see who is coming.",
  weekBizOver: (n: number) => `Businesses: ${n} over`,
  whoTitle: (day: string) => `Who is coming on ${day}`,
  whoLocal: (pct: number) => `About ${pct}% will be domestic visitors from Japan.`,
  whoTop: (country: string, pct: string) => ` The largest inbound group is from ${country}, at ${pct}%.`,
  whoPeak: (n: number, names: string) => ` It is a travel peak in ${n === 1 ? "one country" : `${n} countries`} (${names}).`,
  whoSeason: (season: string) => ` The ${season} is under way.`,
  allOthers: "All others",
  byCountry: "Visitors by home country",
  compareWeek: "Compare the visitor mix across the whole week",
  mixInbound: "Inbound visitors only, so the smaller groups are easier to compare.",
  mixEveryone: "Every visitor, by home country. Golden Week, Obon and Lunar New Year change the mix.",
  shown: "Visitors shown",
  everyone: "Everyone",
  inboundOnly: "Inbound only",
  legend: "Legend",
  otherNote: "Other covers all remaining countries.",
  mixCaption: (hub: string) => `Visitor mix by day at ${hub}`,
  day: "Day",
  chartTitle: "People per day through the week",
  chartIntro: (cap: string) => `The red dashed line is the daily limit of ${cap} people. The shaded band marks the day you picked.`,
  compareActuals: "Compare with actuals",
  forecastLine: "Forecast",
  actualLine: "What happened",
  tipExpected: (n: string) => `About ${n} people expected`,
  tipActual: (n: string) => `${n} actually came`,
  tipShare: (pct: number) => `${pct}% of the daily limit`,
  accuracy: (pct: string) =>
    `This week the forecast was within ${pct}% of what actually happened, on average. The real counts are shown only to check the forecast; it was made without them.`,
  chartCaption: (hub: string) => `People per day at ${hub}`,
  chartHead: { day: "Day", forecast: "Forecast", actual: "Actual", share: "Share of limit", holidays: "Holidays" },
  // chat
  chatTitle: "Ask the data",
  chatIntro: "Ask in plain English. The AI reads the forecast database and shows how it worked out each answer.",
  suggestions: [
    "What should we prepare for Obon on Friday?",
    "Which location needs extra staff on Friday?",
    "Which day last month was busiest at Kawaguchiko Station?",
    "Will we need Chinese-speaking staff at Kawaguchiko this weekend?",
    "How did last Saturday compare with the week before?",
    "Do we need Korean-speaking staff at Otsuki tomorrow?",
  ],
  howWorked: "How this answer was worked out",
  lookedUp: "Looked up:",
  tools: { get_forecast: "get forecast", get_actuals: "get actuals", run_sql: "run sql", get_nationality_surge: "get nationality surge" } as Record<string, string>,
  times: (n: number) => ` (${n} times)`,
  noAnswer: "No answer this time",
  thinking: "Looking through the data. This can take up to a minute.",
  yourQuestion: "Your question",
  askPlaceholder: "Ask anything about the forecast data...",
  ask: "Ask",
  sqlLimited: (n: number) => `-- limited to ${n} rows by the safety layer`,
  // data explorer
  dataExplorer: "Data Explorer",
  trainingData: "Training Data",
  dataIntro: (today: string | null): Node => (
    <>
      The LightGBM model was trained on a simulated Fuji Kyuko corridor dataset from <strong>1 Jan 2024</strong> to{" "}
      <strong>10 Aug 2025</strong>. The forecast covers Obon week, <strong>11–17 Aug 2025</strong>.
      {today && <> Demo date: <strong>{today}</strong>.</>}
    </>
  ),
  tablesFailed: (e: string) => `The list of tables could not be loaded: ${e}`,
  loadingTables: "Loading the tables",
  rowsFailed: (e: string) => `These rows could not be loaded: ${e}`,
  rows: (n: string) => `${n} rows`,
  noRows: "No rows",
  rangeOf: (a: number, b: number, total: string) => `${a}–${b} of ${total}`,
  year: "Year",
  month: "Month",
  dayFilter: "Day",
  all: "All",
  months: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  search: "Search",
  clear: "Clear",
  showing: (from: string, to: string | null) => `Showing: ${from}${to ? ` to ${to}` : ""}`,
  loading: "Loading...",
  noMatch: "No rows match this filter",
  page: (x: number, y: number) => `Page ${x} of ${y}`,
  prevPage: "Previous page",
  nextPage: "Next page",
};

export type Messages = typeof en;

const UNIT_EXPECTED_JA: Record<string, string> = {
  riders: "人（乗車見込み）", entries: "件（入場見込み）", guests: "人（利用見込み）", transactions: "件（取引見込み）",
};
const UNIT_JA: Record<string, string> = { riders: "人", entries: "件", guests: "人", transactions: "件" };

const ja: Messages = {
  people: "人",
  langToggleLabel: "表示言語",
  sections: "セクション",
  nav: { week: "今週", briefing: "ブリーフィング", group: "グループへの影響", forecast: "予測", ai: "AIに質問", data: "データ" },
  corridor: "富士急沿線",
  footer: "富士急沿線の公開情報に基づくシミュレーション運行データ — プロトタイプのデモです。",
  scenarioTitle: "将来計画シナリオ",
  scenarioText: "2025年8月のシミュレーション需要に、計画中および新しい施設を組み合わせています。一部の施設は2025年8月時点では開業していませんでした。",
  backToDashboard: "ダッシュボードに戻る",
  dashboard: "ダッシュボード",
  tryAgain: "再試行",
  showTable: "数値を表で表示",
  loadingForecast: "今週の予測を読み込み中",
  forecastFailed: "予測を読み込めませんでした",
  startBackend: "backendフォルダーでバックエンドを起動してから、このページを再読み込みしてください:",
  exploreTitle: "予測を詳しく見る",
  exploreIntro: "拠点と日付を選ぶと、混雑の見込みと来訪者の内訳を確認できます。",
  peak: (day) => `${day}が今週のピークです`,
  nothingOver: "今週は上限を超える見込みはありません",
  groupBusinesses: (n) => `グループ事業${n}件`,
  overLimit: (parts) => `${parts}が上限超過`,
  peakSubline: (over, biz) => `${over}の見込みです${biz ? `（${biz}）` : ""}。`,
  planChange: (day) => `${day}は雨で富士山の視界が悪く、通常と異なる対応が必要です。`,
  todayLine: (day, n, last, season) => (
    <>本日{day}：4つの拠点で約{n}人の見込みです。予測期間は{last}まで{season ? `・${season}` : ""}。</>
  ),
  peopleToday: (cap) => `本日の見込み人数（上限 ${cap}人）`,
  hubStatus: (label) => `拠点: ${label}`,
  bizOver: (n, total) => `事業: ${total}件中${n}件が上限超過`,
  bizWithin: "事業: すべて上限内",
  attentionTitle: "今週の要注意日",
  attentionIntro: "通常と異なる対応が必要な日を先に、続いて上限超過の多い順に表示します。日付を選ぶと下に詳細が開きます。",
  checkingBiz: "グループ事業を確認しています…",
  noneOver: "今週、上限を超える見込みの拠点・グループ事業はありません。",
  rainHeadline: "雨で富士山の視界不良、通常と異なる対応が必要",
  rainDetail: (mm, ropeway, over) =>
    `日中の降水量${mm} mm。パノラマロープウェイは上限の${ropeway}%まで減少${over ? `。${over}が上限超過` : ""}。` +
    "ロープウェイと屋外アトラクションの要員を、雨天でも利用できる富士飛行社と戦慄迷宮、サ電サウナへ移し、FUJIYAMA CONNECTで雨の日向けの利用を案内してください。",
  hubOverDetail: (name, pct) => `${name} 1日の上限の${pct}%`,
  peakTag: "ピーク",
  open: "開く",
  iconOver: "上限超過",
  iconRain: "雨",
  surgesTitle: "来訪者の急増",
  surgesChecking: "来訪者の急増を確認しています…",
  surgesFailed: (e) => `来訪者の急増を確認できませんでした: ${e}`,
  surgesNone: "通常の1.5倍以上に増える来訪者グループはありません。",
  surgeRegion: { Domestic: "国内", Western: "欧米", "East Asian": "東アジア", Other: "海外" },
  surgeTimes: (a, b) => (a === b ? `約${a}倍` : `${a}〜${b}倍`),
  surgeHeadline: (times, group, day, holiday) => `${group}の来訪者が通常の${times}、${day}（${holiday}）`,
  everyHub: "すべての拠点",
  surgeAt: (places) => `対象: ${places}。`,
  prepare: (services) => `準備: ${services}。`,
  samePrep: (day) => `${day}と同じ準備。`,
  seeBusyDays: "拠点ごとの混雑日をすべて見る",
  capNone: (pct) => `1日の上限の${pct}%を超える見込みの拠点はありません。`,
  capIntro: (pct) => `1日の上限の${pct}%を超える見込みの日（混雑の大きい順）。`,
  capHead: { location: "拠点", status: "状態", day: "日付", expected: "見込み", limit: "1日の上限", share: "上限比" },
  briefingTitle: "朝のブリーフィング",
  briefingIntro: "各拠点の準備事項を予測から作成しています。詳しい説明はその下にあります。",
  briefingFailed: (e) => `ブリーフィングを読み込めませんでした: ${e}`,
  loadingBriefing: "ブリーフィングを読み込み中",
  prepareTitle: "準備事項",
  detail: "前週比の詳細",
  detailByGemini: "（Geminiが作成、数値は検証済み）",
  mixToday: "本日の来訪者の出身国（4拠点合計）",
  groupTitle: "同じ来訪者が、すべての事業へ",
  groupIntro:
    "高速バスと富士急行線で河口湖に到着した来訪者は、周遊バス、富士急ハイランド、パノラマロープウェイ、ホテルとサ電サウナ、駅の店舗へと向かいます。各事業に何人が流れるかは、来訪者の内訳（東京からの日帰り客か、宿泊する訪日客か）と天候によって変わります。",
  groupFailed: (e) => `グループへの影響を読み込めませんでした: ${e}`,
  loadingGroup: "グループへの影響を読み込み中",
  dayTabs: "日付",
  today: "本日",
  tabOver: (n) => `超過${n}件`,
  tabWithin: "すべて上限内",
  tabPeak: "・ピーク",
  arriving: (day, hub) => `${day}: 高速バスと富士急行線で${hub}に到着`,
  bizOverCount: (n, total) => `${total}事業中${n}事業が上限超過`,
  everyWithin: "すべての事業が上限内",
  rainBannerTitle: (mm) => `雨で富士山の視界不良：日中の降水量${mm} mm`,
  rainBannerBody:
    "パノラマロープウェイと富士急ハイランドの屋外アトラクションは減少し、下吉田の電車サウナ「サ電」、ホテルマウント富士の飲食・日帰り利用、駅の店舗は増加します。要員を、雨天でも利用できる富士飛行社と戦慄迷宮、サウナ、ホテルへ移し、FUJIYAMA CONNECTで雨の日向けの利用を案内してください。",
  unitExpected: (unit) => UNIT_EXPECTED_JA[unit] ?? unit,
  ofCapacity: (pct, cap, unit) => `上限${cap}${UNIT_JA[unit] ?? ""}の${pct}%`,
  rainChip: (sign, pct) => `雨天 ${sign}${pct}%`,
  groupFootnote:
    "各事業に流れる割合は来訪者の内訳によって異なります。東京からの日帰り客はほとんど宿泊しませんが、訪日客の多くは宿泊します。転換率と上限は計画上の想定値です。",
  meterLabel: (label) => `${label}：上限に対する割合`,
  meterValue: (v, over) => `上限の${v}%${over ? "、上限超過" : ""}`,
  hubGroup: "拠点",
  hubShort: { shinjuku: "バスタ新宿", otsuki: "大月", kawaguchiko: "河口湖", gotemba: "御殿場・山中湖" },
  hubRole: { shinjuku: "高速バスの玄関口", otsuki: "JR乗り換え", kawaguchiko: "富士五湖の拠点", gotemba: "静岡側の支線" },
  routeLegend: "実線：高速バスと富士急行線。破線：静岡側へのバス支線。",
  weekTitle: "日ごとの混雑見込み",
  weekIntro: "日付を選ぶと来訪者の内訳が表示されます。",
  weekBizOver: (n) => `事業: 超過${n}件`,
  whoTitle: (day) => `${day}の来訪者`,
  whoLocal: (pct) => `約${pct}%が日本国内からの来訪者です。`,
  whoTop: (country, pct) => `海外からの最大グループは${country}で、${pct}%です。`,
  whoPeak: (n, names) => `${n}か国で旅行シーズンのピークです（${names}）。`,
  whoSeason: (season) => `${season}の期間中です。`,
  allOthers: "その他すべて",
  byCountry: "出身国別の来訪者",
  compareWeek: "1週間の来訪者構成を比較する",
  mixInbound: "海外からの来訪者のみを表示しています。小さなグループも比較しやすくなります。",
  mixEveryone: "すべての来訪者を出身国別に表示しています。ゴールデンウィーク、お盆、旧正月で構成が変わります。",
  shown: "表示する来訪者",
  everyone: "全員",
  inboundOnly: "海外のみ",
  legend: "凡例",
  otherNote: "「その他」には残りすべての国が含まれます。",
  mixCaption: (hub) => `${hub}の日別来訪者構成`,
  day: "日付",
  chartTitle: "1週間の日別人数",
  chartIntro: (cap) => `赤い破線は1日の上限（${cap}人）です。網掛けは選択中の日付を示します。`,
  compareActuals: "実績と比較",
  forecastLine: "予測",
  actualLine: "実績",
  tipExpected: (n) => `約${n}人の見込み`,
  tipActual: (n) => `実績 ${n}人`,
  tipShare: (pct) => `1日の上限の${pct}%`,
  accuracy: (pct) =>
    `今週の予測と実績の差は平均${pct}%以内でした。実績は予測の検証のためだけに表示しています。予測は実績を使わずに作成されています。`,
  chartCaption: (hub) => `${hub}の日別人数`,
  chartHead: { day: "日付", forecast: "予測", actual: "実績", share: "上限比", holidays: "休日" },
  chatTitle: "データに質問する",
  chatIntro: "日本語で質問できます。AIが予測データベースを読み取り、各回答の根拠を表示します。",
  suggestions: [
    "金曜日のお盆に向けて何を準備すべきですか？",
    "金曜日に増員が必要な拠点はどこですか？",
    "先月、河口湖駅で最も混雑した日はいつですか？",
    "今週末、河口湖に中国語を話せるスタッフは必要ですか？",
    "先週の土曜日は、その前の週と比べてどうでしたか？",
    "明日、大月に韓国語を話せるスタッフは必要ですか？",
  ],
  howWorked: "この回答の根拠",
  lookedUp: "参照したデータ:",
  tools: { get_forecast: "予測", get_actuals: "実績", run_sql: "SQLクエリ", get_nationality_surge: "国籍別の急増" },
  times: (n) => `（${n}回）`,
  noAnswer: "今回は回答できませんでした",
  thinking: "データを確認しています。最大1分ほどかかる場合があります。",
  yourQuestion: "質問",
  askPlaceholder: "予測データについて何でも質問してください…",
  ask: "送信",
  sqlLimited: (n) => `-- 安全機構により${n}行までに制限`,
  dataExplorer: "データエクスプローラー",
  trainingData: "学習データ",
  dataIntro: (today) => (
    <>
      LightGBMモデルは、富士急沿線のシミュレーションデータ（<strong>2024年1月1日</strong>〜<strong>2025年8月10日</strong>
      ）で学習しています。予測期間はお盆週の<strong>2025年8月11日〜17日</strong>です。
      {today && <>デモ上の日付: <strong>{today}</strong>。</>}
    </>
  ),
  tablesFailed: (e) => `テーブル一覧を読み込めませんでした: ${e}`,
  loadingTables: "テーブルを読み込み中",
  rowsFailed: (e) => `行を読み込めませんでした: ${e}`,
  rows: (n) => `${n}行`,
  noRows: "行なし",
  rangeOf: (a, b, total) => `${total}件中 ${a}〜${b}件`,
  year: "年",
  month: "月",
  dayFilter: "日",
  all: "すべて",
  months: ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"],
  search: "検索",
  clear: "クリア",
  showing: (from, to) => `表示中: ${from}${to ? `〜${to}` : ""}`,
  loading: "読み込み中…",
  noMatch: "この条件に一致する行はありません",
  page: (x, y) => `${y}ページ中${x}ページ`,
  prevPage: "前のページ",
  nextPage: "次のページ",
};

// ---------- provider, hook, toggle ----------
const STORAGE_KEY = "transitpulse-lang";
const Ctx = createContext<{ lang: Lang; setLang: (l: Lang) => void }>({ lang: "en", setLang: () => {} });

export function LangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");
  setCurrentLang(lang); // before children render, so plain helpers (dates, errors) follow the toggle

  useEffect(() => {
    if (localStorage.getItem(STORAGE_KEY) === "ja") setLangState("ja");
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  // Saved only on a click. Saving on every render would overwrite "ja" with the initial "en" while a page loads.
  const setLang = (l: Lang) => {
    localStorage.setItem(STORAGE_KEY, l);
    setLangState(l);
  };

  return <Ctx.Provider value={{ lang, setLang }}>{children}</Ctx.Provider>;
}

export function useI18n() {
  const { lang, setLang } = useContext(Ctx);
  return { lang, setLang, t: lang === "ja" ? ja : en, tr: (s: string) => trFor(lang, s) };
}

// Two-option switch for the top right of every page: EN | 日本語.
export function LangToggle() {
  const { lang, setLang, t } = useI18n();
  return (
    <div role="group" aria-label={t.langToggleLabel} className="inline-flex shrink-0 rounded-lg border border-line bg-surface p-0.5 text-sm">
      {([["en", "EN", "English"], ["ja", "日本語", "日本語"]] as const).map(([value, label, full]) => (
        <button
          key={value}
          type="button"
          lang={value}
          aria-pressed={lang === value}
          aria-label={full}
          onClick={() => setLang(value)}
          className={`min-h-8 whitespace-nowrap rounded-md px-3 font-medium outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-accent ${
            lang === value ? "bg-accent text-accent-ink" : "text-ink-2 hover:text-ink"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

// Shown under the header of every page: the facilities and the demo date come from different years.
export function ScenarioNote() {
  const { t } = useI18n();
  return (
    <p role="note" className="border-b border-line bg-sunken px-4 py-2 text-center text-sm text-ink-2">
      <strong className="font-semibold text-ink">{t.scenarioTitle}</strong>
      <span aria-hidden> · </span>
      {t.scenarioText}
    </p>
  );
}
