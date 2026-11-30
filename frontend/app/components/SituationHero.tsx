"use client";

import { ChevronRight, CloudRain, OctagonAlert, Users } from "lucide-react";
import { useI18n } from "../i18n";
import {
  ARRIVAL_HUB, Cascade, DayLoad, Forecast, STATUS_TONE, Surge, byActionNeeded, capacityStatus, dayLoads, disclosure,
  fmt, fmtDay, fmtDayLong, focusDay, listJoin, mostCommon, panel, problemCount, segmentShort,
} from "../lib";
import CapacityTable from "./CapacityTable";
import LimitBar from "./LimitBar";

const about = (n: number) => fmt(Math.round(n / 100) * 100);
type I18n = ReturnType<typeof useI18n>;

// "Gotemba / Lake Yamanaka and 5 group businesses over their limit"
function overPhrase(d: DayLoad, { t, tr }: I18n) {
  const parts = [
    ...d.hubsOver.map((h) => tr(h.name)),
    ...(d.bizOver.length ? [t.groupBusinesses(d.bizOver.length)] : []),
  ];
  return t.overLimit(listJoin(parts), d.hubsOver.length + d.bizOver.length > 1);
}

export default function SituationHero({ forecasts, cascade, surges, surgesError, aside, onPickDay }: {
  forecasts: Forecast[];
  cascade: Cascade | null;
  surges?: Surge[];
  surgesError: string | null;
  aside: React.ReactNode;
  onPickDay: (date: string) => void; // opens that day in Group Impact and the forecast explorer
}) {
  const i18n = useI18n();
  const { t, tr } = i18n;
  const today = forecasts[0].today;
  const todayTotal = forecasts.reduce((sum, f) => sum + f.daily[0].total_riders, 0);
  const season = forecasts[0].daily[0].season;
  const lastDay = forecasts[0].daily[forecasts[0].daily.length - 1].date;

  const loads = cascade ? dayLoads(forecasts, cascade) : null;
  const focus = loads ? focusDay(loads) : null;
  const ranked = loads ? loads.filter((d) => problemCount(d) > 0 || d.rainy).sort(byActionNeeded) : [];
  const planChange = loads?.find((d) => d.rainy);
  const topSurges = surges
    ? [...surges].sort((a, b) => b.extra_riders - a.extra_riders).slice(0, 3).sort((a, b) => a.date.localeCompare(b.date))
    : [];

  return (
    <section id="today" className="scroll-mt-28 py-10 lg:scroll-mt-16 sm:py-12" aria-labelledby="today-heading">
      <h1 id="today-heading" className="max-w-4xl text-balance text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
        {!focus ? fmtDayLong(today) : problemCount(focus) > 0 ? t.peak(fmtDayLong(focus.date)) : t.nothingOver}
      </h1>
      {focus && problemCount(focus) > 0 && (
        <p className="mt-3 max-w-3xl text-lg text-ink">
          {t.peakSubline(overPhrase(focus, i18n), focus.bizOver.length > 0 ? listJoin(focus.bizOver.map((b) => segmentShort(b.id))) : null)}
          {planChange && planChange.date !== focus.date && t.planChange(fmtDayLong(planChange.date))}
        </p>
      )}
      <p className="mt-2 text-ink-2">
        {t.todayLine(
          fmtDayLong(today),
          <span className="font-semibold text-ink">{about(todayTotal)}</span>,
          fmtDayLong(lastDay),
          season ? tr(season) : null,
        )}
      </p>

      <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {forecasts.map((f) => (
          <LocationCard
            key={f.location}
            forecast={f}
            businessesOver={f.location === ARRIVAL_HUB && cascade ? cascade.days[0].segments.filter((s) => s.capacity_pct >= 100).length : undefined}
            businessTotal={cascade?.days[0].segments.length}
          />
        ))}
      </div>

      <div className="mt-10 grid items-start gap-10 lg:grid-cols-2 lg:gap-12">
        <div id="attention" className="scroll-mt-28 lg:scroll-mt-16">
          <h2 className="text-xl font-semibold">{t.attentionTitle}</h2>
          <p className="mt-1 text-sm text-ink-2">{t.attentionIntro}</p>

          {!loads ? (
            <p className="mt-4 text-sm text-ink-2">{t.checkingBiz}</p>
          ) : ranked.length === 0 ? (
            <p className="mt-4 text-ink-2">{t.noneOver}</p>
          ) : (
            <ol className="mt-4 space-y-3">
              {ranked.map((d) => (
                <DayItem key={d.date} day={d} cascade={cascade!} peak={d.date === focus?.date} onPick={onPickDay} />
              ))}
            </ol>
          )}

          <h3 className="mt-8 text-base font-semibold">{t.surgesTitle}</h3>
          {!surges ? (
            <p className="mt-2 text-sm text-ink-2">{surgesError ? t.surgesFailed(surgesError) : t.surgesChecking}</p>
          ) : surges.length === 0 ? (
            <p className="mt-2 text-sm text-ink-2">{t.surgesNone}</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {topSurges.map((s) => {
                // name an action list once; later items with the same list point back to the first
                const first = topSurges.find((x) => x.services === s.services)!;
                const places = s.locations.length === 4 ? t.everyHub : listJoin(s.locations.map(tr));
                return (
                  <li key={`${s.date}-${s.region}`} className="flex gap-3 text-sm">
                    <Users size={16} className="mt-0.5 shrink-0 text-accent" aria-hidden />
                    <div>
                      <p className="font-semibold">
                        {t.surgeHeadline(
                          t.surgeTimes(s.ratio_min, s.ratio_max),
                          t.surgeRegion[s.region] ?? s.region,
                          fmtDay(s.date),
                          tr(s.holiday.split(", ")[0]),
                        )}
                      </p>
                      <p className="mt-0.5 text-ink-2">
                        {t.surgeAt(places)} {first === s ? t.prepare(tr(s.services)) : t.samePrep(fmtDay(first.date))}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          <details className="mt-6">
            <summary className={disclosure}>{t.seeBusyDays}</summary>
            <CapacityTable forecasts={forecasts} />
          </details>
        </div>

        {aside}
      </div>
    </section>
  );
}

function DayItem({ day, cascade, peak, onPick }: { day: DayLoad; cascade: Cascade; peak: boolean; onPick: (date: string) => void }) {
  const i18n = useI18n();
  const { t, tr } = i18n;
  const c = cascade.days.find((x) => x.date === day.date)!;
  const ropeway = c.segments.find((s) => s.id === "ropeway");
  const biz = [...day.bizOver].sort((a, b) => b.pct - a.pct).map((b) => `${segmentShort(b.id)} ${Math.round(b.pct)}%`);
  const hubs = day.hubsOver.map((h) => t.hubOverDetail(tr(h.name), Math.round(h.pct)));
  const over = problemCount(day) > 0;

  return (
    <li>
      <button
        type="button"
        onClick={() => onPick(day.date)}
        className={`group flex w-full gap-3 rounded-xl border p-4 text-left outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-page ${
          day.rainy ? "border-weather/40 bg-weather-wash/60 hover:border-weather"
            : peak ? "border-critical/40 bg-critical-wash/50 hover:border-critical" : "border-line bg-surface hover:border-ink-2"
        }`}
      >
        <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${day.rainy ? "bg-weather-wash" : "bg-critical-wash"}`}>
          {day.rainy
            ? <CloudRain size={15} className="text-weather" aria-label={t.iconRain} />
            : <OctagonAlert size={15} className="text-critical" aria-label={t.iconOver} />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">
            {fmtDay(day.date)}: {day.rainy ? t.rainHeadline : overPhrase(day, i18n)}
            {peak && <span className="ml-2 rounded-full bg-critical px-2 py-0.5 text-xs font-semibold text-accent-ink">{t.peakTag}</span>}
          </p>
          <p className="mt-0.5 text-sm tabular-nums text-ink-2">
            {day.rainy
              ? t.rainDetail(day.rainMm, Math.round(ropeway?.capacity_pct ?? 0), over ? listJoin([...hubs, ...biz]) : null)
              : `${listJoin([...hubs, ...biz])}${i18n.lang === "ja" ? "。" : "."}`}
          </p>
        </div>
        <span className="flex shrink-0 items-center gap-1 self-center text-xs font-medium text-accent">
          <span className="hidden sm:inline">{t.open}</span>
          <ChevronRight size={16} aria-hidden className="transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transition-none" />
        </span>
      </button>
    </li>
  );
}

function LocationCard({ forecast, businessesOver, businessTotal }: { forecast: Forecast; businessesOver?: number; businessTotal?: number }) {
  const { t, tr } = useI18n();
  const day = forecast.daily[0];
  const s = capacityStatus(day.capacity_used_pct);
  const holiday = mostCommon(Object.values(day.holidays));

  return (
    <div className={`${panel} flex flex-col self-start p-4 sm:p-5`}>
      <p className="text-sm font-semibold text-ink">{tr(forecast.location_name)}</p>
      <p className="mt-3 text-2xl font-bold tabular-nums tracking-tight sm:text-3xl">{fmt(day.total_riders)}</p>
      <p className="mt-0.5 text-xs text-muted">{t.peopleToday(fmt(forecast.daily_capacity))}</p>
      <LimitBar pct={day.capacity_used_pct} status={s.status} label={tr(forecast.location_name)} className="mt-4" />
      <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1.5">
        <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_TONE[s.status]}`}>
          {businessesOver !== undefined ? t.hubStatus(s.label) : s.label}
        </span>
        {businessesOver !== undefined && (
          // Kawaguchiko feeds the group businesses, so its card shows both layers, never just "Normal".
          <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
            businessesOver > 0 ? STATUS_TONE.over : STATUS_TONE.normal
          }`}>
            {businessesOver > 0 && <OctagonAlert size={12} aria-hidden />}
            {businessesOver > 0 ? t.bizOver(businessesOver, businessTotal ?? 0) : t.bizWithin}
          </span>
        )}
        {holiday && <span className="text-xs text-ink-2">{tr(holiday)}</span>}
      </div>
    </div>
  );
}
