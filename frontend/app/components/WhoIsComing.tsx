"use client";

import { useI18n } from "../i18n";
import { Forecast, countryName, countryWithArticle, disclosure, fmtDayLong, listJoin } from "../lib";
import NationalityChart from "./NationalityChart";

export default function WhoIsComing({ forecast, day }: { forecast: Forecast; day: string }) {
  const { t, tr } = useI18n();
  const d = forecast.daily.find((x) => x.date === day) ?? forecast.daily[0];
  const entries = Object.entries(d.nationality_mix_pct).sort((a, b) => b[1] - a[1]);
  const top = entries.filter(([code]) => code !== "OTHER").slice(0, 5);
  const rows: [string, number][] = [
    ...top.map(([code, pct]): [string, number] => [countryName(code), pct]),
    [t.allOthers, 100 - top.reduce((sum, [, pct]) => sum + pct, 0)],
  ];
  const local = d.nationality_mix_pct.JP ?? 0;
  const [topCode, topPct] = entries.find(([code]) => code !== "JP" && code !== "OTHER") ?? ["", 0];
  const holidayNames = [...new Set(Object.values(d.holidays))].map(tr);
  const holidayCount = Object.keys(d.holidays).length;

  return (
    <div className="mt-10">
      <h3 className="text-lg font-semibold">{t.whoTitle(fmtDayLong(d.date))}</h3>
      <p className="mt-1 max-w-prose text-ink-2">
        {t.whoLocal(Math.round(local))}
        {t.whoTop(countryWithArticle(countryName(topCode)), topPct.toFixed(1))}
        {holidayCount > 0 && t.whoPeak(holidayCount, listJoin(holidayNames))}
        {d.season && t.whoSeason(tr(d.season))}
      </p>

      <ul className="mt-6 max-w-2xl space-y-3" aria-label={t.byCountry}>
        {rows.map(([name, pct]) => (
          <li key={name} className="grid grid-cols-[7.5rem_1fr_3.25rem] items-center gap-3 text-sm sm:grid-cols-[9rem_1fr_3.5rem]">
            <span className="truncate font-medium">{name}</span>
            <span className="h-2.5 overflow-hidden rounded-full bg-sunken" aria-hidden>
              <span className="block h-full rounded-full bg-accent transition-all duration-500 motion-reduce:transition-none" style={{ width: `${pct}%` }} />
            </span>
            <span className="text-right tabular-nums text-ink-2">{pct.toFixed(1)}%</span>
          </li>
        ))}
      </ul>

      <details className="mt-6">
        <summary className={disclosure}>{t.compareWeek}</summary>
        <NationalityChart forecast={forecast} />
      </details>
    </div>
  );
}
