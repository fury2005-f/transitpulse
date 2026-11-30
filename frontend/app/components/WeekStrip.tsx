"use client";

import { OctagonAlert, TriangleAlert } from "lucide-react";
import { useI18n } from "../i18n";
import { Forecast, STATUS_TONE as TONE, capacityStatus, fmt, fmtDay, mostCommon } from "../lib";

export default function WeekStrip({ forecast, selected, onSelect, businessesOver }: {
  forecast: Forecast;
  selected: string;
  onSelect: (date: string) => void;
  businessesOver?: Record<string, number>; // only for the hub that feeds the group businesses
}) {
  const { t, tr } = useI18n();
  return (
    <div className="mt-10">
      <h3 className="text-lg font-semibold">{t.weekTitle}</h3>
      <p className="mt-1 text-sm text-ink-2">{t.weekIntro}</p>
      <ol className="scroll-x mt-5 grid auto-cols-[minmax(7rem,1fr)] grid-flow-col gap-3 pb-2">
        {forecast.daily.map((d) => {
          const s = capacityStatus(d.capacity_used_pct);
          const on = d.date === selected;
          const holiday = mostCommon(Object.values(d.holidays));
          return (
            <li key={d.date}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => onSelect(d.date)}
                className={`flex h-full w-full flex-col items-start rounded-xl glass p-4 text-left outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-accent ${
                  on ? "!border-accent ring-1 ring-accent" : "hover:!border-ink-2"
                }`}
              >
                <span className="text-sm text-ink-2">{fmtDay(d.date)}</span>
                <span className="mt-1.5 text-xl font-bold tabular-nums">{fmt(d.total_riders)}</span>
                <span className="text-xs text-muted">{t.people}</span>
                <span className={`mt-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${TONE[s.status]}`}>
                  {s.status === "over" && <OctagonAlert size={12} aria-hidden />}
                  {s.status === "busy" && <TriangleAlert size={12} aria-hidden />}
                  {businessesOver ? t.hubStatus(s.label) : s.label}
                </span>
                {businessesOver && businessesOver[d.date] > 0 && (
                  <span className={`mt-1.5 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${TONE.over}`}>
                    <OctagonAlert size={12} aria-hidden />
                    {t.weekBizOver(businessesOver[d.date])}
                  </span>
                )}
                {holiday && <span className="mt-2 text-xs text-ink-2">{tr(holiday)}</span>}
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
