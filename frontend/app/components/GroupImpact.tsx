"use client";

import { useEffect, useRef } from "react";
import { ArrowDown, ArrowDownRight, ArrowUpRight, Bed, Bus, CableCar, CloudRain, FerrisWheel, ShoppingBag, TrainFront } from "lucide-react";
import { useI18n } from "../i18n";
import { Cascade, STATUS_TONE, capacityStatus, fmt, fmtDay, panel } from "../lib";
import LimitBar from "./LimitBar";

const ICONS = { loop_bus: Bus, theme_park: FerrisWheel, ropeway: CableCar, hotel: Bed, retail: ShoppingBag } as const;

// focusDate: the week's worst day, picked by lib.ts focusDay (the same rule as the headline and the briefing).
// selectedDate is owned by the page, so "Needs attention" items can open a day here; it defaults to today.
export default function GroupImpact({ data, error, focusDate, selectedDate, onSelectDate }: {
  data: Cascade | null;
  error: string | null;
  focusDate?: string;
  selectedDate: string | null;
  onSelectDate: (date: string) => void;
}) {
  const { t, tr } = useI18n();
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const scroller = useRef<HTMLDivElement>(null);
  const found = data ? data.days.findIndex((d) => d.date === selectedDate) : -1;
  const selected = found < 0 ? 0 : found;
  const setSelected = (i: number) => onSelectDate(data!.days[i].date);

  // On narrow screens the tab row scrolls sideways: keep the selected day in view.
  useEffect(() => {
    const tab = tabs.current[selected];
    const row = scroller.current;
    if (!tab || !row) return;
    const left = tab.offsetLeft - 16;
    if (left < row.scrollLeft || tab.offsetLeft + tab.offsetWidth > row.scrollLeft + row.clientWidth) {
      const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      row.scrollTo({ left, behavior: smooth ? "smooth" : "auto" });
    }
  }, [selected, data]);

  const overCount = (i: number) => data!.days[i].segments.filter((s) => s.capacity_pct >= 100).length;
  const day = data?.days[selected];
  const overToday = day?.segments.filter((s) => s.capacity_pct >= 100) ?? [];

  // Arrow keys move between day tabs (WAI-ARIA tabs pattern).
  function onKey(e: React.KeyboardEvent, i: number) {
    const n = data!.days.length;
    const next = e.key === "ArrowRight" ? (i + 1) % n : e.key === "ArrowLeft" ? (i - 1 + n) % n
      : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : -1;
    if (next < 0) return;
    e.preventDefault();
    setSelected(next);
    tabs.current[next]?.focus();
  }

  return (
    <section id="group" className="section-divide scroll-mt-28 py-10 lg:scroll-mt-16" aria-labelledby="group-title">
      <h2 id="group-title" className="text-2xl font-bold tracking-tight">{t.groupTitle}</h2>
      <p className="mt-2 max-w-prose text-ink-2">{t.groupIntro}</p>

      {error ? (
        <p className="mt-6 text-sm text-ink-2" role="alert">{t.groupFailed(error)}</p>
      ) : !data || !day ? (
        <div className="mt-8 h-64 animate-pulse rounded-xl bg-sunken motion-reduce:animate-none" role="status">
          <span className="sr-only">{t.loadingGroup}</span>
        </div>
      ) : (
        <>
          <div ref={scroller} className="scroll-x relative -mx-4 mt-6 px-4 pb-1 sm:mx-0 sm:px-0">
            <div className="flex w-max gap-2" role="tablist" aria-label={t.dayTabs}>
              {data.days.map((d, i) => {
                const over = overCount(i);
                const on = i === selected;
                return (
                  <button
                    key={d.date}
                    ref={(el) => { tabs.current[i] = el; }}
                    id={`group-tab-${i}`}
                    role="tab"
                    aria-selected={on}
                    aria-controls="group-panel"
                    tabIndex={on ? 0 : -1}
                    onClick={() => setSelected(i)}
                    onKeyDown={(e) => onKey(e, i)}
                    className={`flex flex-col items-start rounded-lg border px-3 py-2 text-left text-sm outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-accent ${
                      on ? "border-accent bg-accent text-accent-ink" : "border-line bg-surface text-ink-2 hover:border-ink-2 hover:text-ink"
                    }`}
                  >
                    <span className="flex items-center gap-1.5 font-medium">
                      {d.rainy_low_visibility && <CloudRain size={14} aria-label={t.iconRain} />}
                      {i === 0 ? t.today : fmtDay(d.date)}
                    </span>
                    <span className={`text-xs ${on ? "text-accent-ink/85" : over > 0 ? "font-semibold text-critical" : "text-muted"}`}>
                      {over > 0 ? t.tabOver(over) : t.tabWithin}
                      {d.date === focusDate ? t.tabPeak : ""}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div id="group-panel" role="tabpanel" aria-labelledby={`group-tab-${selected}`}>
            <div className={`${panel} mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 p-5`}>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sunken">
                <TrainFront size={20} className="text-accent" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-ink-2">
                  {t.arriving(fmtDay(day.date), tr(day.arrival_hub))}
                </p>
                <p className="text-2xl font-bold tabular-nums tracking-tight">
                  {fmt(day.transport_total)} <span className="text-base font-normal text-ink-2">{t.people}</span>
                </p>
              </div>
              <p className={`w-full text-sm sm:w-auto sm:text-right ${overToday.length > 0 ? "font-semibold text-critical" : "text-ink-2"}`}>
                {overToday.length > 0
                  ? t.bizOverCount(overToday.length, day.segments.length)
                  : t.everyWithin}
              </p>
            </div>

            {day.rainy_low_visibility && (
              <div className="mt-3 flex items-start gap-3 rounded-xl border border-weather/30 bg-weather-wash p-4" role="note">
                <CloudRain size={20} className="mt-0.5 shrink-0 text-weather" aria-hidden />
                <div className="text-sm">
                  <p className="font-semibold text-weather">
                    {t.rainBannerTitle(day.daytime_rain_mm)}
                  </p>
                  <p className="mt-1 text-ink">{t.rainBannerBody}</p>
                </div>
              </div>
            )}

            <div className="flex justify-center py-3" aria-hidden>
              <ArrowDown size={22} className="text-muted" />
            </div>

            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
              {day.segments.map((s) => {
                const Icon = ICONS[s.id as keyof typeof ICONS] ?? Bus;
                const st = capacityStatus(s.capacity_pct);
                return (
                  <div key={s.id} className={`${panel} flex flex-col p-4 sm:p-5`}>
                    <div className="flex items-start gap-2">
                      <Icon size={16} className="mt-0.5 shrink-0 text-accent" aria-hidden />
                      <h3 className="text-sm font-medium text-ink-2">{tr(s.name)}</h3>
                    </div>
                    <p className="mt-3 text-2xl font-bold tabular-nums tracking-tight">{fmt(s.volume)}</p>
                    <p className="text-xs text-muted">{t.unitExpected(s.unit)}</p>
                    {s.weather_factor !== 1 && (
                      <p className="mt-2 inline-flex w-fit items-center gap-1 rounded-full bg-weather-wash px-2 py-0.5 text-xs font-semibold text-weather">
                        {s.weather_factor < 1 ? <ArrowDownRight size={12} aria-hidden /> : <ArrowUpRight size={12} aria-hidden />}
                        {t.rainChip(s.weather_factor > 1 ? "+" : "", Math.round((s.weather_factor - 1) * 100))}
                      </p>
                    )}
                    <div className="mt-auto pt-4">
                      <LimitBar pct={s.capacity_pct} status={st.status} label={tr(s.name)} />
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_TONE[st.status]}`}>{st.label}</span>{" "}
                        <span className="text-xs tabular-nums text-ink-2">{t.ofCapacity(Math.round(s.capacity_pct), fmt(s.capacity), s.unit)}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <p className="mt-6 max-w-prose text-xs text-muted">{t.groupFootnote}</p>
        </>
      )}
    </section>
  );
}
