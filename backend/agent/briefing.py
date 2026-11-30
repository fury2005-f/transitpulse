# ALL DATA IS SYNTHETIC — this is a method demonstration.
"""Morning operations briefing.

Facts come from the same tools the agent uses. Gemini only rewrites them as prose; if its draft
contains any number that is not in the facts, the draft is rejected and a plain template is used.
"""

import hashlib
import json
import os
import re
import uuid
from collections import Counter
from datetime import date, timedelta
from functools import lru_cache

from google.genai import types

from agent import japanese as ja
from agent.loop import audit, generate
from agent.tools import get_forecast, get_nationality_surge
from cascade import ARRIVAL_HUB, cascade_for_day
from database import LOCATIONS, TODAY, season
from forecast import HORIZON_DAYS
from nationality import profiles

PROMPT = """You are writing the morning operations briefing a Fuji Kyuko operations manager reads before the
daily stand-up. The corridor runs from Shinjuku (highway buses) and Otsuki (JR transfer to the Fujikyuko
Line) to Kawaguchiko and Gotemba / Lake Yamanaka. Write plain, natural English for people, not a data dump.

A per-hub "What to prepare" checklist (the "prepare" facts) is shown above your text, so your text is
the supporting detail. Do not write a "What to prepare" section and do not repeat the checklist.

Format (under 170 words, no title line):
- One short opening paragraph: what today looks like (mention the "season" if set, as already under way)
  and that "focus_day" is the week's peak day (say why: the hubs and businesses over their limit).
  Never call a different day the peak. Only the hubs listed in focus_day are over their limit:
  name them, and never say that all hubs are. Call the businesses "the group businesses" (never "local"
  or "surrounding" businesses). The opening gives
  today's expected total (today_total_riders) and makes no comparisons; in the bullets, write
  "compared with <number> on the same day last week".
- A heading "What stands out", then 2 or 3 bullets, each one sentence about one location and day (always write the date),
  saying how it compares with the same day last week and why (for example Obon or Golden Week).
- If "weather_pivot" is present, a heading "Weather pivot", then these sentences, filled in from the facts:
  "On <weekday and day>, rain and low Mt. Fuji visibility are expected to change demand. Demand falls at
  <full business name> (<its change>) and ..., and rises at <full business name> (<its change>) and ...
  <weekday and day> is the one day that needs a different plan." Use the full name of every business in
  weather_pivot, each with its own change, for example "(-70%)". Never call a business indoor.

Rules:
- Rider numbers for today and later are forecasts: write "is expected to see", "will see", never
  past tense. Only "same day last week" numbers happened already.
- Say "people", never "riders" or "passengers".
- Never copy field names (such as "change_vs_last_week_pct" or "total riders") into the text.
- Write dates as weekday and day, for example "Thursday 14 August", never as 2025-08-14.
- Use only numbers that appear in the FACTS, copied exactly, with thousands separators (26,548).
  Round nothing, and add no other numbers, estimates or percentages.
- Do not repeat a phrase or an action list. If the same preparation applies on several days, say it
  once and name the days together. Each bullet must say something the others do not.
- Do not use markdown bold or tables.

FACTS:
"""

# One distinct action per location, so the briefing never gives every site the same advice.
SITE_ACTIONS = {
    "shinjuku": "Fujiyama Connect highway bus web booking guidance at the Fujigoko gates",
    "otsuki": "Multilingual staff at the JR-to-Fujikyuko Line transfer and IC card (Suica/PASMO) gate flow support",
    "kawaguchiko": "Multilingual staff (EN/ZH/KO) at the ticket gates and extra Fujigoko loop bus departures",
    "gotemba": "Driver shift & fleet load balancing on the Gotemba and Lake Yamanaka routes",
}
# Crisp versions of the visitor-group actions, for the stand-up checklist.
REGION_ACTION = {
    "Domestic": "extra Fujigoko departures and Suica/PASMO gate staff",
    "East Asian": "ZH/KO staff and Alipay/WeChat Pay readiness",
    "Western": "EN staff and contactless card readiness",
    "Other": "EN staff and Fujiyama Connect web booking guidance",
}
# Japanese versions of the checklist actions (same meaning, word for word where possible).
SITE_ACTIONS_JA = {
    "shinjuku": "富士五湖方面のりばでFUJIYAMA CONNECTの高速バスWeb予約を案内",
    "otsuki": "JR線から富士急行線への乗り換え口に多言語スタッフを配置し、交通系IC（Suica/PASMO）改札の流れを補助",
    "kawaguchiko": "改札に多言語スタッフ（英語・中国語・韓国語）を配置し、富士五湖エリア周遊バスを増便",
    "gotemba": "御殿場・山中湖方面路線の乗務員シフトと車両配置を調整",
}
REGION_ACTION_JA = {
    "Domestic": "富士五湖方面の増便とSuica/PASMO改札スタッフ",
    "East Asian": "中国語・韓国語スタッフとAlipay/WeChat Pay決済の準備",
    "Western": "英語スタッフとタッチ決済の準備",
    "Other": "英語スタッフとFUJIYAMA CONNECTのWeb予約案内",
}
# Rain-friendly places: the park's site lists both rides as usable in rain (雨天時利用可).
RAIN_ACTION_JA = "ロープウェイ要員を富士飛行社、戦慄迷宮、サ電へ移し、FUJIYAMA CONNECTで雨の日向けの利用を案内"
WEATHER_PIVOT_JA = ("ロープウェイと屋外アトラクションの要員を、雨天でも利用できる富士飛行社と戦慄迷宮、下吉田の電車サウナ「サ電」、"
                    "ホテルマウント富士 ヴィニェット コレクションの飲食・日帰り利用へ移し、"
                    "FUJIYAMA CONNECTで雨の日向けの利用を案内してください。")

# The Japanese briefing is a translation of the English one, so both say the same thing.
TRANSLATE_JA = f"""Translate this operations briefing into natural, polite business Japanese (です・ます調) for a railway
and tourism company. Translate every sentence, in the same order, with the same bullets and the same meaning.
Add nothing, leave nothing out, and return only the translation.
- Headings: "What stands out" = 注目点, "Weather pivot" = 天候による対応.
- Keep every number exactly as written. "-70%" stays -70%, "+20%" stays +20%. Count people with 人.
- "is expected to see 26,547 people" = 26,547人の利用が見込まれます. "the group businesses" = グループ事業.
- "across the corridor" = 沿線全体で. "over their limit" = 上限を超える (never 限界 or 定員).
- "same day last week" = 前週の同じ曜日, for example 「前週の同じ曜日の5,250人に対し、7,633人の見込みです」.
- "is the one day that needs a different plan" = は、通常と異なる計画が必要な唯一の日です.
- "the week's peak day" = 今週のピーク日 (never 本日のピーク日).
- Write dates like 8月14日（木）. Keep Q-STAGE, Suica and PASMO as they are.
- Use exactly these Japanese names, and never add the English name in brackets:
{ja.GLOSSARY}

BRIEFING:
"""

RAIN_ACTION = "move ropeway staff to Fuji Hikosha, Senritsu Meikyu and SADEN; promote rainy-day options on Fujiyama Connect"
WEATHER_PIVOT = ("Shift ropeway and outdoor ride staff to the rain-friendly Fuji Hikosha and Senritsu Meikyu rides, the "
                 "SADEN railcar sauna at Shimoyoshida and Hotel Mt. Fuji Vignette Collection dining/day-use, and "
                 "promote rainy-day options via Fujiyama Connect.")

_NUMBER = re.compile(r"\d+(?:\.\d+)?")
APPROVED_PATH = os.path.join(os.path.dirname(__file__), "approved_briefing.json")
_cached: dict[str, dict] = {}  # per language; only Gemini results are cached

# Surges are grouped by region so one line covers e.g. all Western visitors on a day.
# Services None = use that country's own preferred_services (single-country regions).
INBOUND_SERVICES = ("Multilingual staff (EN/ZH/KO) at Kawaguchiko & Otsuki, Alipay/WeChat Pay & contactless card "
                    "readiness, Fujiyama Connect highway bus web booking guidance")
REGIONS = {
    "Domestic": (["JP"], None),
    "East Asian": (["TW", "KR", "CN"], INBOUND_SERVICES),
    "Western": (["US", "EU"], INBOUND_SERVICES),
    "Other": (["OTHER"], INBOUND_SERVICES),
}
REGION_OF = {nat: region for region, (nats, _) in REGIONS.items() for nat in nats}


def group_surges(surge_list: list[dict]) -> list[dict]:
    """One entry per (day, region), covering every location where that region surges."""
    groups: dict[tuple, list[dict]] = {}
    for s in surge_list:
        groups.setdefault((s["date"], REGION_OF[s["nationality"]]), []).append(s)

    out, first_seen = [], {}
    for (day, region), members in sorted(groups.items()):
        nats, services = REGIONS[region]
        countries = list(dict.fromkeys(m["name"] for m in sorted(members, key=lambda m: -m["expected_riders"])))
        locations = list(dict.fromkeys(m["location_name"] for m in members))
        low, high = min(m["ratio"] for m in members), max(m["ratio"] for m in members)
        expected = sum(m["expected_riders"] for m in members)
        extra = expected - sum(m["usual_riders"] for m in members)
        holiday = ", ".join(dict.fromkeys(m["holiday"] for m in members))
        services = services or profiles().loc[nats[0], "preferred_services"]
        # say an action list once; later days point back to it instead of repeating it
        first = first_seen.setdefault(services, members[0]["weekday"])
        action = services if first == members[0]["weekday"] else f"keep {first}'s setup running"
        ratio = f"{low}x" if low == high else f"{low}-{high}x"
        who = f"{region} visitors" + (f" ({', '.join(countries)})" if len(nats) > 1 else "")
        where = ("all locations" if len(locations) == len(LOCATIONS)
                 else " and ".join([", ".join(locations[:-1]), locations[-1]]) if len(locations) > 1
                 else locations[0])
        out.append({
            "date": day, "weekday": members[0]["weekday"], "region": region, "countries": countries,
            "locations": locations, "ratio_min": low, "ratio_max": high,
            "expected_riders": expected, "extra_riders": extra, "holiday": holiday, "services": services,
            "recommendation": (f"{members[0]['weekday']} {day}, {where}: {who} {ratio} normal, "
                               f"about {expected:,} riders ({holiday}). Recommend: {action}."),
        })
    return sorted(out, key=lambda g: (g["date"], -g["extra_riders"]))


@lru_cache(maxsize=2)
def build_facts(lang: str = "en") -> dict:
    days = [TODAY + timedelta(days=i) for i in range(HORIZON_DAYS)]
    forecasts = [get_forecast(loc, d.isoformat()) for loc in LOCATIONS for d in days]

    unusual = sorted(forecasts, key=lambda f: abs(f["change_vs_last_week_pct"]), reverse=True)[:3]

    riders = Counter()
    for f in forecasts:
        if f["date"] == TODAY.isoformat():
            riders.update(f["expected_riders_by_nationality"])
    total = sum(riders.values())
    names = profiles()["name"]

    surge_list = get_nationality_surge(TODAY.isoformat(), HORIZON_DAYS)["surges"]
    grouped = group_surges(surge_list)

    cascades = [cascade_for_day(d) for d in days]
    pivot = None
    rainy = [c for c in cascades if c["rainy_low_visibility"]]
    if rainy:
        c = rainy[0]
        change = {s["name"]: round((s["weather_factor"] - 1) * 100) for s in c["segments"] if s["weather_factor"] != 1}
        pivot = {  # "+60%" strings keep the sign and unit in the prose
            "date": c["date"], "weekday": c["weekday"], "daytime_rain_mm": c["daytime_rain_mm"],
            "condition": "rain and low Mt. Fuji visibility",
            "rain_down_pct": {k: f"{v:+d}%" for k, v in change.items() if v < 0},
            "rain_up_pct": {k: f"{v:+d}%" for k, v in change.items() if v > 0},
            "recommendation": WEATHER_PIVOT,
        }

    return {
        "date": TODAY.isoformat(),
        "weekday": TODAY.strftime("%A"),
        "unusual": [
            {k: f[k] for k in ("location_name", "date", "weekday", "total_riders",
                               "same_day_last_week_actual", "change_vs_last_week_pct", "holidays_today")}
            for f in unusual
        ],
        "season": season(TODAY),
        # the sum of the hub totals on screen (adding up the rounded visitor groups can be off by one)
        "today_total_riders": sum(f["total_riders"] for f in forecasts if f["date"] == TODAY.isoformat()),
        "today_mix_pct": {names[n]: round(v / total * 100, 1) for n, v in riders.most_common()},
        "surges": [{k: v for k, v in g.items() if k != "recommendation"} for g in grouped],
        "recommendations": [g["recommendation"] for g in grouped],
        "site_actions": {LOCATIONS[k]: v for k, v in SITE_ACTIONS.items()},
        "weather_pivot": pivot,
        "focus_day": focus_day(forecasts, cascades),
        "prepare": prepare_checklist(forecasts, surge_list, pivot, lang),
    }


def _day(date: str, weekday: str) -> str:
    return f"{weekday[:3]} {int(date[8:])}"  # "Sat 16"


def prepare_checklist(forecasts: list[dict], surge_list: list[dict], pivot: dict | None, lang: str = "en") -> list[dict]:
    """Stand-up checklist: per hub, its standing action, then the days that need something extra.
    Built from the facts, so every number in it is grounded. `hub` stays in English (the frontend translates it)."""
    jp = lang == "ja"
    day = ja.day_label if jp else _day
    out = []
    for key, hub in LOCATIONS.items():
        extras = []  # (date, text): sorted by day below
        for f in forecasts:
            if f["location"] == key and f["capacity_used_pct"] >= 100:
                pct = f["capacity_used_pct"]
                extras.append((f["date"], f"{day(f['date'], f['weekday'])}: " + (
                    f"1日の上限の{pct}%。臨時バスと整列誘導の要員を追加" if jp
                    else f"{pct}% of the daily limit; add relief buses and queue staff")))
        for region in REGION_ACTION:
            # this hub's own surges: a figure shared between hubs would be wrong for each of them
            hits = [s for s in surge_list if s["location"] == key and REGION_OF[s["nationality"]] == region]
            if hits:
                days = ("、" if jp else ", ").join(dict.fromkeys(day(s["date"], s["weekday"]) for s in hits))
                lo, hi = min(s["ratio"] for s in hits), max(s["ratio"] for s in hits)
                if jp:
                    ratio = f"{lo}倍" if lo == hi else f"{lo}〜{hi}倍"
                    text = f"{days}: {ja.REGION[region]}の旅客が急増（通常の{ratio}）。{REGION_ACTION_JA[region]}"
                else:
                    ratio = f"{lo}x" if lo == hi else f"{lo}-{hi}x"
                    text = f"{days}: {region.lower()} surge ({ratio} normal); {REGION_ACTION[region]}"
                extras.append((hits[0]["date"], text))
        if key == ARRIVAL_HUB and pivot:
            extras.append((pivot["date"], f"{day(pivot['date'], pivot['weekday'])}: " + (
                f"雨で富士山の視界不良。{RAIN_ACTION_JA}" if jp else f"rain and low Mt. Fuji visibility; {RAIN_ACTION}")))
        first = SITE_ACTIONS_JA[key] if jp else SITE_ACTIONS[key]
        out.append({"hub": hub, "actions": [first] + [text for _, text in sorted(extras)]})
    return out


def focus_day(forecasts: list[dict], cascades: list[dict]) -> dict:
    """The week's worst day: most hubs + group businesses over their limit, then the highest load.
    The dashboard ranks days with the same rule (frontend/app/lib.ts: focusDay), so both name one day."""
    def load(c: dict) -> tuple:
        hubs = [f for f in forecasts if f["date"] == c["date"]]
        over_hubs = [f["location_name"] for f in hubs if f["capacity_used_pct"] >= 100]
        over_biz = [s["name"] for s in c["segments"] if s["capacity_pct"] >= 100]
        peak = max([f["capacity_used_pct"] for f in hubs] + [s["capacity_pct"] for s in c["segments"]])
        return len(over_hubs) + len(over_biz), peak, over_hubs, over_biz
    c = max(cascades, key=lambda c: load(c)[:2])
    _, _, over_hubs, over_biz = load(c)
    return {"date": c["date"], "weekday": c["weekday"], "hubs_over_limit": over_hubs, "businesses_over_limit": over_biz}


def ungrounded_numbers(text: str, facts: dict) -> list[str]:
    allowed = set(_NUMBER.findall(json.dumps(facts))) | {"1", "2", "3"}  # 1-3 for section numbering
    allowed |= {n.lstrip("0") for n in allowed if n.isdigit() and n.lstrip("0")}  # "08" in a date -> 8月
    return [n for n in _NUMBER.findall(text.replace(",", "")) if n not in allowed]


def wrong_claims(text: str, facts: dict, lang: str = "en") -> list[str]:
    """Mistakes the number check cannot see: a day left out, "last year", or "all hubs" over their limit.
    ponytail: catches the mistakes seen in real drafts, not every false sentence; use a second-model check if needed."""
    jp = lang == "ja"
    days = {u["date"] for u in facts["unusual"]} | {facts["focus_day"]["date"]}
    if facts["weather_pivot"]:
        days.add(facts["weather_pivot"]["date"])
    found = []
    for d in sorted(days):
        day = date.fromisoformat(d)
        label = f"{day.month}月{day.day}日" if jp else f"{day.day} {day:%B}"
        if label not in text:
            found.append(f"missing day {label}")
    if p := facts["weather_pivot"]:
        for name, change in {**p["rain_down_pct"], **p["rain_up_pct"]}.items():
            shown = ja.name(name) if jp else name
            if shown not in text or change not in text[text.rfind(shown) + len(shown):][:25]:
                found.append(f"missing {shown} {change}")
    if re.search("前年|昨年" if jp else r"last year", text, re.I):
        found.append("compares with last year")
    if jp and re.search("本日のピーク|今日のピーク", text):
        found.append("calls today the peak")
    if jp and re.search("(?:本日|今日)[^。]{0,30}(?:計画|唯一)", text):
        found.append("calls today the day with a different plan")
    all_hubs = (r"(?:全拠点|(?:すべて|全て)の拠点)[^。]{0,40}(?:超|上限)" if jp
                else r"\ball (?:four )?(?:the )?(?:hubs|locations|stations)\b[^.]{0,60}\b(?:limit|capacity)")
    if len(facts["focus_day"]["hubs_over_limit"]) < len(LOCATIONS) and re.search(all_hubs, text, re.I):
        found.append("says all hubs are over their limit")
    return found


def _numbers(text: str) -> set[str]:
    return {n.lstrip("0") or "0" for n in _NUMBER.findall(text.replace(",", ""))}


def translation_problems(text: str, english: str, facts: dict) -> list[str]:
    """Why a Japanese translation cannot be shown: lost or invented numbers, or a wrong claim."""
    lost = [f"lost number {n}" for n in sorted(_numbers(english) - _numbers(text))]
    if text.count("前週の同じ曜日") != english.lower().count("same day last week"):
        lost.append("lost a same-day-last-week comparison")
    english_words = set(re.findall(r"[A-Za-z]{3,}", text)) - {"STAGE", "FUJIYAMA", "CONNECT", "Suica", "PASMO"}
    lost += [f"untranslated {w}" for w in sorted(english_words)]
    return lost + [f"number {n}" for n in ungrounded_numbers(text, facts)] + wrong_claims(text, facts, "ja")


def template(facts: dict) -> str:
    lines = [f"TransitPulse morning briefing: {facts['weekday']} {facts['date']} (simulated data)", "",
             "Top 3 unusual"]
    for i, u in enumerate(facts["unusual"], 1):
        hol = ", ".join(dict.fromkeys(u["holidays_today"].values())) or "no public holiday"
        lines.append(f"{i}. {u['location_name']}, {u['weekday']} {u['date']}: {u['total_riders']:,} riders "
                     f"forecast, {u['change_vs_last_week_pct']:+.1f}% vs same day last week ({hol}).")
    mix = ", ".join(f"{k} {v}%" for k, v in list(facts["today_mix_pct"].items())[:5])
    lines += ["", f"Today's visitor mix ({facts['today_total_riders']:,} riders, all locations): {mix}.",
              "", "Recommended actions"]
    lines += [f"- {r}" for r in facts["recommendations"]] or ["- No nationality surges in the next 7 days."]
    if p := facts["weather_pivot"]:
        down = ", ".join(f"{k} {v}" for k, v in p["rain_down_pct"].items())
        up = ", ".join(f"{k} {v}" for k, v in p["rain_up_pct"].items())
        lines += ["", "Weather pivot",
                  f"{p['weekday']} {p['date']}: {p['condition']} ({p['daytime_rain_mm']} mm daytime rain). "
                  f"Demand down ({down}); demand up ({up}). {p['recommendation']}"]
    return "\n".join(lines)


def template_ja(facts: dict) -> str:
    """Japanese fallback briefing: same content as template(), used when Gemini is unavailable."""
    lines = [f"TransitPulse 朝のブリーフィング：{ja.day_label(facts['date'], facts['weekday'])}（シミュレーションデータ）", "",
             "注目すべき3件"]
    for i, u in enumerate(facts["unusual"], 1):
        hol = "、".join(dict.fromkeys(ja.name(h) for h in u["holidays_today"].values())) or "祝日なし"
        lines.append(f"{i}. {ja.name(u['location_name'])}、{ja.day_label(u['date'], u['weekday'])}: 予測 {u['total_riders']:,}人、"
                     f"前週同曜日比 {u['change_vs_last_week_pct']:+.1f}%（{hol}）。")
    mix = "、".join(f"{ja.name(k)} {v}%" for k, v in list(facts["today_mix_pct"].items())[:5])
    lines += ["", f"本日の来訪者構成（全拠点で{facts['today_total_riders']:,}人）: {mix}。", "", "推奨アクション"]
    for g in facts["surges"]:
        ratio = f"{g['ratio_min']}倍" if g["ratio_min"] == g["ratio_max"] else f"{g['ratio_min']}〜{g['ratio_max']}倍"
        where = "、".join(ja.name(x) for x in g["locations"])
        hol = "、".join(ja.name(h) for h in g["holiday"].split(", "))
        lines.append(f"- {ja.day_label(g['date'], g['weekday'])}、{where}: {ja.REGION[g['region']]}の旅客が通常の{ratio}、"
                     f"約{g['expected_riders']:,}人（{hol}）。準備: {REGION_ACTION_JA[g['region']]}。")
    if not facts["surges"]:
        lines.append("- 今後7日間に国籍別の急増はありません。")
    if p := facts["weather_pivot"]:
        down = "、".join(f"{ja.name(k)} {v}" for k, v in p["rain_down_pct"].items())
        up = "、".join(f"{ja.name(k)} {v}" for k, v in p["rain_up_pct"].items())
        lines += ["", "天候による対応",
                  f"{ja.day_label(p['date'], p['weekday'])}: 雨で富士山の視界不良（日中の降水量 {p['daytime_rain_mm']} mm）。"
                  f"需要が減少（{down}）、需要が増加（{up}）。{WEATHER_PIVOT_JA}"]
    return "\n".join(lines)


def _draft(prompt: str, problems) -> tuple[str | None, str | None]:
    """Ask Gemini, checking the answer with problems(text). Returns (text, None) or (None, why not)."""
    note = None
    try:
        for _ in range(2):  # a rejected draft gets one more try before the template is used
            _, response = generate(prompt, types.GenerateContentConfig(temperature=0.2))
            text = response.text or ""
            bad = problems(text)
            if text and not bad:
                return text, None
            note = f"Gemini draft rejected ({', '.join(bad[:5]) or 'empty'}); template used instead."
    except Exception as e:  # missing key, network or API error: the template still works
        note = f"Gemini unavailable ({e}); template used instead."
    return None, note


def _fingerprint(facts: dict) -> str:
    return hashlib.sha256(json.dumps(facts, sort_keys=True).encode()).hexdigest()


def _approved(lang: str, facts: dict) -> str | None:
    """The saved Gemini text a person has read, but only while the facts are exactly the ones it was written from."""
    if not os.path.exists(APPROVED_PATH):
        return None
    with open(APPROVED_PATH, encoding="utf-8") as f:
        saved = json.load(f).get(lang)
    return saved["text"] if saved and saved["facts"] == _fingerprint(facts) else None


def get_briefing(lang: str = "en", use_approved: bool = True) -> dict:
    if lang in _cached:
        return _cached[lang]
    facts = build_facts(lang)
    if use_approved and (saved := _approved(lang, facts)):
        _cached[lang] = {"date": facts["date"], "source": "gemini", "note": "Saved Gemini briefing, already reviewed.",
                         "text": saved, "facts": facts}
        return _cached[lang]
    if lang == "ja":
        english = get_briefing("en", use_approved)
        # an English template has a hand-written Japanese twin, so there is nothing to translate
        text, note = (_draft(TRANSLATE_JA + english["text"], lambda t: translation_problems(t, english["text"], facts))
                      if english["source"] == "gemini" else (None, english["note"]))
    else:
        text, note = _draft(
            PROMPT + json.dumps(facts, indent=1, ensure_ascii=False),
            lambda t: [f"number {n}" for n in ungrounded_numbers(t, facts)] + wrong_claims(t, facts))
    source = "gemini" if text else "template"
    text = text or (template_ja if lang == "ja" else template)(facts)
    audit(uuid.uuid4().hex[:12], "briefing", source=source, note=note, lang=lang)
    result = {"date": facts["date"], "source": source, "note": note, "text": text, "facts": facts}
    if source == "gemini":
        _cached[lang] = result
    return result


if __name__ == "__main__":
    # From backend/:  python -m agent.briefing          prints a fresh English + Japanese pair from Gemini
    #                 python -m agent.briefing --save   also saves it. Read both texts before relying on them.
    import sys

    sys.stdout.reconfigure(encoding="utf-8")
    pair = {lang: get_briefing(lang, use_approved=False) for lang in ("en", "ja")}
    for lang, b in pair.items():
        print(f"===== {lang}: {b['source']} {b['note'] or ''}\n{b['text']}\n")
    if "--save" in sys.argv:
        if any(b["source"] != "gemini" for b in pair.values()):
            sys.exit("Not saved: Gemini did not produce both texts.")
        with open(APPROVED_PATH, "w", encoding="utf-8") as f:
            json.dump({lang: {"facts": _fingerprint(b["facts"]), "text": b["text"]} for lang, b in pair.items()},
                      f, ensure_ascii=False, indent=1)
        print("Saved:", APPROVED_PATH)
