"use client";

import { OctagonAlert, TriangleAlert } from "lucide-react";
import { useI18n } from "../i18n";
import { Forecast, capacityStatus, fmt, fmtDay } from "../lib";

const ALERT_FROM = 80; // % of daily limit

export default function CapacityTable({ forecasts }: { forecasts: Forecast[] }) {
  const { t, tr } = useI18n();
  const rows = forecasts
    .flatMap((f) =>
      f.daily
        .filter((d) => d.capacity_used_pct >= ALERT_FROM)
        .map((d) => ({ ...d, location: f.location_name, capacity: f.daily_capacity })),
    )
    .sort((a, b) => b.capacity_used_pct - a.capacity_used_pct);

  if (rows.length === 0) return <p className="mt-4 text-ink-2">{t.capNone(ALERT_FROM)}</p>;

  return (
    <div className="mt-4">
      <p className="text-sm text-ink-2">{t.capIntro(ALERT_FROM)}</p>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[600px] text-left text-sm tabular-nums">
          <thead className="text-ink-2">
            <tr className="border-b border-line">
              <th scope="col" className="py-2 pr-4 font-medium">{t.capHead.location}</th>
              <th scope="col" className="py-2 pr-4 font-medium">{t.capHead.status}</th>
              <th scope="col" className="py-2 pr-4 font-medium">{t.capHead.day}</th>
              <th scope="col" className="py-2 pr-4 text-right font-medium">{t.capHead.expected}</th>
              <th scope="col" className="py-2 pr-4 text-right font-medium">{t.capHead.limit}</th>
              <th scope="col" className="py-2 font-medium">{t.capHead.share}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const over = r.capacity_used_pct >= 100;
              return (
                <tr key={`${r.location}-${r.date}`} className={`border-b border-line last:border-0 ${over ? "bg-critical-wash" : ""}`}>
                  <td className="py-2.5 pl-2 pr-4">{tr(r.location)}</td>
                  <td className="py-2.5 pr-4">
                    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${over ? "bg-critical-wash text-critical" : "bg-busy-wash text-busy"}`}>
                      {over ? <OctagonAlert size={12} aria-hidden /> : <TriangleAlert size={12} aria-hidden />}
                      {capacityStatus(r.capacity_used_pct).label}
                    </span>
                  </td>
                  <td className="whitespace-nowrap py-2.5 pr-4">{fmtDay(r.date)}</td>
                  <td className="py-2.5 pr-4 text-right">{fmt(r.total_riders)}</td>
                  <td className="py-2.5 pr-4 text-right text-ink-2">{fmt(r.capacity)}</td>
                  <td className="py-2.5 pr-2">{Math.round(r.capacity_used_pct)}%</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
