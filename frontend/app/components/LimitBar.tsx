"use client";

import { useI18n } from "../i18n";
import { STATUS_BAR, Status } from "../lib";

// Capacity bar drawn on a 0–150% scale with a tick at the limit, so 103% and 148% look different.
const SCALE = 150;

export default function LimitBar({ pct, status, label, className = "" }: {
  pct: number;
  status: Status;
  label: string; // what is being measured, e.g. "Kawaguchiko Station"
  className?: string;
}) {
  const { t } = useI18n();
  const value = Math.round(pct);
  return (
    <div
      className={`relative h-2 rounded-full bg-sunken ${className}`}
      role="meter"
      aria-label={t.meterLabel(label)}
      aria-valuemin={0}
      aria-valuemax={Math.max(SCALE, value)}
      aria-valuenow={value}
      aria-valuetext={t.meterValue(value, pct >= 100)}
    >
      <div
        className={`h-full rounded-full transition-[width] duration-500 motion-reduce:transition-none ${STATUS_BAR[status]}`}
        style={{ width: `${(Math.min(pct, SCALE) / SCALE) * 100}%` }}
      />
      <span aria-hidden className="absolute -top-1 h-4 w-0.5 rounded-full bg-ink" style={{ left: `${(100 / SCALE) * 100}%` }} />
    </div>
  );
}
