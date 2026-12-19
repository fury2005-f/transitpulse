"use client";

import { useState } from "react";
import { Download, Minus, Plus } from "lucide-react";
import { Fleet, fmt, fmtDay, fmtLongDate } from "../lib";

const listDays = (names: string[]) =>
  names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;

function downloadRoster(data: Fleet, fleet: number) {
  const rows = data.days.flatMap((d) =>
    d.hours.map((h) => [d.date, h.hour, h.passengers, h.vans, Math.max(0, h.vans - fleet)].join(",")),
  );
  const url = URL.createObjectURL(new Blob([["date,hour,passengers,vans_needed,vans_short", ...rows].join("\n")], { type: "text/csv" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: `van-roster-${data.today}.csv` });
  a.click();
  URL.revokeObjectURL(url);
}

// The week as a dispatch board: one row per day, one cell per hour. Red means more vans are needed than we have.
export default function DispatchBoard({ data, day, onDay }: { data: Fleet; day: number; onDay: (i: number) => void }) {
  const planned = data.days[0].fleet_size;
  const [fleet, setFleet] = useState(planned);
  const [hour, setHour] = useState<number | null>(null);

  const peak = Math.max(...data.days.map((d) => d.peak_vans));
  const short = data.days.filter((d) => d.peak_vans > fleet);
  const selected = data.days[day];
  const shown = selected.hours[hour ?? selected.hours.findIndex((h) => h.hour === selected.peak_hour)];
  const clamp = (n: number) => Math.min(400, Math.max(0, n || 0));

  return (
    <section id="board" className="scroll-mt-16 pb-12 pt-10" aria-labelledby="board-title">
      <h1 id="board-title" className="max-w-3xl font-display text-4xl font-bold leading-[1.05] sm:text-6xl">
        {short.length ? `Short of vans on ${listDays(short.map((d) => d.weekday))}` : "The fleet covers the whole week"}
      </h1>
      <p className="mt-4 max-w-prose text-lg text-ink-2">
        {short.length
          ? `The worst hour needs ${peak} vans. Arrange ${peak - fleet} backup vans to cover it.`
          : `The busiest hour needs ${peak} vans, leaving ${fleet - peak} spare.`}
      </p>

      <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
        <div className="flex items-center gap-3">
          <label htmlFor="fleet" className="font-semibold">Vans we have</label>
          <div className="flex items-center rounded-md border border-line bg-surface">
            <button type="button" aria-label="Remove 5 vans" onClick={() => setFleet(clamp(fleet - 5))} className="p-2.5 outline-none hover:bg-sunken focus-visible:ring-2 focus-visible:ring-accent"><Minus size={16} /></button>
            <input id="fleet" type="number" value={fleet} onChange={(e) => setFleet(clamp(e.target.valueAsNumber))} className="w-16 bg-transparent text-center font-display text-2xl font-bold tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-accent" />
            <button type="button" aria-label="Add 5 vans" onClick={() => setFleet(clamp(fleet + 5))} className="p-2.5 outline-none hover:bg-sunken focus-visible:ring-2 focus-visible:ring-accent"><Plus size={16} /></button>
          </div>
        </div>
        {fleet !== planned && (
          <button type="button" onClick={() => setFleet(planned)} className="text-sm underline underline-offset-4">
            Reset to {planned}
          </button>
        )}
        <button type="button" onClick={() => downloadRoster(data, fleet)} className="ml-auto flex items-center gap-2 rounded-md bg-accent px-4 py-2.5 text-sm font-semibold text-accent-ink outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2">
          <Download size={16} aria-hidden /> Download roster
        </button>
      </div>

      <div className="mt-5 overflow-x-auto rounded-md border border-line bg-surface p-3">
        <div className="min-w-[46rem]">
          <div className="grid grid-cols-[6.5rem_repeat(24,minmax(0,1fr))] gap-0.5 pb-1 text-center text-xs text-muted" aria-hidden>
            <span className="text-left">Vans by hour</span>
            {selected.hours.map((h) => <span key={h.hour}>{h.hour.slice(0, 2)}</span>)}
          </div>
          {data.days.map((d, i) => (
            <div key={d.date} className="grid grid-cols-[6.5rem_repeat(24,minmax(0,1fr))] gap-0.5 pt-0.5">
              <button type="button" aria-pressed={i === day} onClick={() => { onDay(i); setHour(null); }} className={`rounded-sm px-1.5 text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-accent ${i === day ? "bg-sign font-semibold" : "hover:bg-sunken"}`}>
                {fmtDay(d.date)}
              </button>
              {d.hours.map((h, j) => {
                const over = h.vans > fleet;
                const load = fleet ? Math.min(h.vans / fleet, 1) : 1;
                return (
                  <button
                    key={h.hour}
                    type="button"
                    onClick={() => { onDay(i); setHour(j); }}
                    aria-label={`${d.weekday} ${h.hour}: ${h.vans} vans${over ? `, ${h.vans - fleet} short` : ""}`}
                    className={`h-9 rounded-sm font-display text-sm tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-accent ${over ? "bg-critical font-bold text-white" : "text-ink"} ${i === day && h === shown ? "ring-2 ring-ink" : ""}`}
                    style={over ? undefined : { background: `rgb(20 33 61 / ${0.04 + load * 0.32})` }}
                  >
                    {h.vans}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <p className="mt-3 text-sm" aria-live="polite">
        <strong>{selected.weekday} {shown.hour}:</strong> {shown.vans} vans for {fmt(shown.passengers)} passengers
        {shown.vans > fleet ? `, ${shown.vans - fleet} short.` : "."}
      </p>

      <h2 className="mt-8 font-display text-2xl font-semibold">Drivers on {fmtLongDate(selected.date).replace(/ \d{4}$/, "")}</h2>
      <dl className="mt-3 grid max-w-xl grid-cols-3 divide-x divide-line">
        {selected.driver_shifts.map((s, i) => (
          <div key={s.shift} className={i ? "px-5" : "pr-5"}>
            <dt className="text-sm text-ink-2">{s.shift}</dt>
            <dd className="font-display text-4xl font-bold tabular-nums">{s.drivers}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 max-w-prose text-xs text-muted">
        Synthetic data. Assumes 20-seat vans filled to 80%, round trips of 2.4 to 3 hours and no pairing of outbound and
        return runs, so counts lean high.
      </p>
    </section>
  );
}
