"use client";

import { useEffect, useState } from "react";
import { Fleet, fmt, fmtDay, getJSON, panel } from "../lib";

export default function FleetPlan() {
  const [data, setData] = useState<Fleet | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState(0);

  useEffect(() => {
    getJSON<Fleet>("/api/fleet")
      .then((f) => {
        setData(f);
        // open on the day that needs the most vans
        const peaks = f.days.map((d) => d.peak_vans);
        setSelected(peaks.indexOf(Math.max(...peaks)));
      })
      .catch((e: Error) => setError(e.message));
  }, []);

  const day = data?.days[selected];
  const top = day ? Math.max(day.peak_vans, day.fleet_size) : 1;

  return (
    <section id="fleet" className="section-divide scroll-mt-14 py-14" aria-labelledby="fleet-title">
      <p className="text-sm font-medium text-accent">Fleet plan</p>
      <h2 id="fleet-title" className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">How many vans, hour by hour</h2>
      <p className="mt-2 max-w-prose text-ink-2">
        The passenger forecast turned into shuttle vans on the road and drivers per shift, across all four pickup points.
      </p>

      {error ? (
        <p className="mt-6 text-sm text-ink-2" role="alert">The fleet plan could not be loaded: {error}</p>
      ) : !data || !day ? (
        <div className="mt-8 h-64 animate-pulse rounded-xl bg-sunken motion-reduce:animate-none" aria-label="Loading fleet plan" />
      ) : (
        <>
          <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="Day">
            {data.days.map((d, i) => (
              <button
                key={d.date}
                role="tab"
                aria-selected={i === selected}
                onClick={() => setSelected(i)}
                className={`rounded-lg px-3 py-2 text-sm outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-accent ${
                  i === selected ? "bg-accent text-accent-ink" : "glass text-ink-2 hover:text-ink"
                }`}
              >
                {fmtDay(d.date)}
                {d.short_hours.length > 0 && (
                  <span className={`ml-2 rounded-full px-1.5 text-xs font-semibold ${i === selected ? "bg-white/20" : "bg-critical-wash text-critical"}`}>
                    short
                  </span>
                )}
              </button>
            ))}
          </div>

          <div className={`${panel} mt-6 p-5`}>
            <p className="text-2xl font-bold tabular-nums tracking-tight">
              {day.peak_vans} <span className="text-base font-normal text-ink-2">vans needed at {day.peak_hour}, fleet of {day.fleet_size}</span>
            </p>
            <p className="mt-1 text-sm text-ink-2">
              {day.short_hours.length > 0
                ? `Short of vans at ${day.short_hours.join(", ")}. Arrange backup vehicles.`
                : "The fleet covers every hour."}
              {day.rain_hours > 0 && ` Rain slows round trips in ${day.rain_hours} hours.`}
            </p>

            <div className="relative mt-6 flex h-40 items-end gap-0.5" role="img" aria-label={`Vans needed by hour, peak ${day.peak_vans} at ${day.peak_hour}`}>
              <span aria-hidden className="absolute inset-x-0 border-t border-dashed border-critical" style={{ bottom: `${(day.fleet_size / top) * 100}%` }} />
              {day.hours.map((h) => (
                <span
                  key={h.hour}
                  title={`${h.hour}: ${h.vans} vans, ${fmt(h.passengers)} passengers`}
                  className={`flex-1 rounded-t ${h.vans > day.fleet_size ? "bg-critical" : "bg-accent"}`}
                  style={{ height: `${(h.vans / top) * 100}%` }}
                />
              ))}
            </div>
            <div className="mt-1 flex justify-between text-xs text-muted" aria-hidden>
              <span>00:00</span><span>06:00</span><span>12:00</span><span>18:00</span><span>23:00</span>
            </div>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {day.driver_shifts.map((s) => (
              <div key={s.shift} className={`${panel} p-5`}>
                <p className="text-sm font-medium text-ink-2">Shift {s.shift}</p>
                <p className="mt-2 text-2xl font-bold tabular-nums">{s.drivers}</p>
                <p className="text-xs text-muted">drivers at the busiest hour</p>
              </div>
            ))}
          </div>

          <p className="mt-6 text-xs text-muted">
            Synthetic data. Assumes 20-seat vans filled to 80%, round trips of 2.4 to 3 hours, 25% longer in rain, and no
            pairing of outbound and return runs, so the van count is an upper bound. Dashed line: fleet size.
          </p>
        </>
      )}
    </section>
  );
}
