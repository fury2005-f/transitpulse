"use client";

import { useState } from "react";
import { ChevronDown, Download, Minus, Plus } from "lucide-react";
import { Fleet, fmtLongDate } from "../lib";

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

// One plain line per day: enough vans or not, and when. Hour-by-hour detail opens on click.
const clock = (h: number) => (h % 24 === 0 ? "midnight" : h === 12 ? "noon" : `${h % 12}${h % 24 < 12 ? "am" : "pm"}`);

// [3,4,5,18] -> "3am to 6am and 6pm to 7pm"
function when(hours: number[]) {
  const spans: [number, number][] = [];
  for (const h of hours) {
    const last = spans[spans.length - 1];
    if (last && last[1] === h) last[1] = h + 1;
    else spans.push([h, h + 1]);
  }
  return listDays(spans.map(([a, b]) => `${clock(a)} to ${clock(b)}`));
}

const SHIFT_NAMES = ["Night (midnight to 8am)", "Day (8am to 4pm)", "Evening (4pm to midnight)"];

export default function DispatchBoard({ data, day, onDay }: { data: Fleet; day: number; onDay: (i: number) => void }) {
  const planned = data.days[0].fleet_size;
  const [fleet, setFleet] = useState(planned);
  const [open, setOpen] = useState<number | null>(null);

  const short = data.days.filter((d) => d.peak_vans > fleet);
  const clamp = (n: number) => Math.min(400, Math.max(0, n || 0));
  const worst = data.days.reduce((a, d) => (d.peak_vans > a.peak_vans ? d : a));
  const scale = Math.max(worst.peak_vans, fleet) * 1.15;
  const busiest = `${worst.weekday} at ${clock(Number(worst.peak_hour.slice(0, 2)))}`;

  return (
    <>
    <section id="board" className="bg-ink pb-10 pt-8 text-white selection:bg-white selection:text-ink lg:pb-14 lg:pt-12" aria-labelledby="board-title">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-stretch lg:gap-12">
        <div className="flex flex-col justify-center">
          <h1 id="board-title" className="text-balance font-display text-5xl font-bold leading-[1.02] xl:text-6xl">
            {short.length ? `You need more vans on ${listDays(short.map((d) => d.weekday))}` : "You have enough vans all week"}
          </h1>
          <p className="mt-5 text-lg text-white/80" aria-live="polite">
            {short.length
              ? `The busiest time is ${busiest}, when you are ${worst.peak_vans - fleet} vans short.`
              : `Even at the busiest time, ${busiest}, you have ${fleet - worst.peak_vans} vans spare.`}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <label htmlFor="fleet" className="text-lg font-semibold">Vans you have</label>
            <div className="flex items-center rounded-lg border-2 border-white bg-surface text-ink">
              <button type="button" aria-label="Remove 5 vans" onClick={() => setFleet(clamp(fleet - 5))} className="p-4 outline-none hover:bg-sunken focus-visible:ring-2 focus-visible:ring-accent"><Minus size={20} /></button>
              <input id="fleet" type="number" value={fleet} onChange={(e) => setFleet(clamp(e.target.valueAsNumber))} className="w-20 bg-transparent text-center font-display text-4xl font-bold tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-accent" />
              <button type="button" aria-label="Add 5 vans" onClick={() => setFleet(clamp(fleet + 5))} className="p-4 outline-none hover:bg-sunken focus-visible:ring-2 focus-visible:ring-accent"><Plus size={20} /></button>
            </div>
          </div>
          <a href="#days" className="mt-6 w-fit rounded-lg bg-white px-5 py-3 font-semibold text-ink outline-none hover:bg-sunken focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-ink">
            {short.length ? "See which days are short" : "See the week day by day"}
          </a>
          <p className="mt-3 text-sm text-white/70">Try another number and watch the red disappear.</p>
          <p className="mt-6 text-sm text-white/70">A week planner for an airport shuttle service in Bangalore, using sample data.</p>
        </div>

        <figure className="flex flex-col rounded-2xl glass p-5 text-ink sm:p-7">
          <figcaption className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="font-display text-2xl font-semibold">Vans needed this week</span>
            <span className="text-sm text-ink-2">Red means you do not have enough</span>
          </figcaption>
          <div className="relative mt-4 flex min-h-64 flex-1 items-stretch gap-2 sm:gap-3">
            {data.days.map((d, i) => (
              <button
                key={d.date}
                type="button"
                onClick={() => { setOpen(i); onDay(i); document.getElementById("days")?.scrollIntoView({ block: "nearest" }); }}
                aria-label={`${d.weekday}: at most ${d.peak_vans} vans needed. Show details.`}
                className="group flex flex-1 flex-col rounded outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <span className="flex flex-1 items-end gap-px" aria-hidden>
                  {d.hours.map((h) => (
                    <span
                      key={h.hour}
                      className={`rise flex-1 rounded-t-sm transition-colors duration-300 motion-reduce:transition-none ${h.vans > fleet ? "bg-critical" : "bg-bar group-hover:bg-accent"}`}
                      style={{ height: `${(h.vans / scale) * 100}%` }}
                    />
                  ))}
                </span>
                <span className={`mt-2 text-center text-sm ${d.peak_vans > fleet ? "font-bold text-critical" : "text-ink-2"}`} aria-hidden>
                  {d.weekday.slice(0, 3)}
                </span>
              </button>
            ))}
            {/* bottom offset skips the 1.75rem day-label row */}
            <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-7 top-0">
              <span className="absolute inset-x-0 border-t-2 border-dashed border-ink transition-[bottom] duration-300 motion-reduce:transition-none" style={{ bottom: `${(fleet / scale) * 100}%` }}>
                <span className="absolute -top-7 left-0 rounded bg-ink px-2 py-0.5 text-sm font-bold text-white">Your vans: {fleet}</span>
              </span>
            </span>
          </div>
        </figure>
      </div>
      </div>
    </section>

    <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10 pb-12" aria-labelledby="days">
      <h2 id="days" className="mt-12 scroll-mt-20 font-display text-3xl font-bold">Day by day</h2>
      <ul className="mt-4 overflow-hidden rounded-md border border-line bg-surface">
        {data.days.map((d, i) => {
          const missing = d.peak_vans - fleet;
          const shortHours = d.hours.flatMap((h, j) => (h.vans > fleet ? [j] : []));
          const isOpen = open === i;
          const top = Math.max(d.peak_vans, fleet, 1);
          return (
            <li key={d.date} className="border-b border-line last:border-0">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => { setOpen(isOpen ? null : i); onDay(i); }}
                className={`grid w-full grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-4 py-3.5 text-left outline-none hover:bg-sunken focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent sm:grid-cols-[14rem_12rem_1fr_auto] ${i === day ? "bg-page" : ""}`}
              >
                <span className="font-semibold">{fmtLongDate(d.date).replace(/ \d{4}$/, "")}</span>
                <span className={`justify-self-end font-display text-xl font-bold sm:justify-self-start ${missing > 0 ? "text-critical" : "text-ink-2"}`}>
                  {missing > 0 ? `${missing} vans short` : "Enough vans"}
                </span>
                <span className="text-sm text-ink-2">{missing > 0 ? when(shortHours) : ""}</span>
                <ChevronDown size={18} aria-hidden className={`justify-self-end transition-transform ${isOpen ? "rotate-180" : ""}`} />
              </button>

              {isOpen && (
                <div className="border-t border-line px-4 py-5">
                  <p className="text-sm">Vans needed through the day. Red means more than you have.</p>
                  <div className="mt-3 flex h-28 items-end gap-0.5" role="img" aria-label={`At most ${d.peak_vans} vans are needed`}>
                    {d.hours.map((h) => (
                      <span key={h.hour} title={`${h.hour}: ${h.vans} vans`} className={`flex-1 ${h.vans > fleet ? "bg-critical" : "bg-bar"}`} style={{ height: `${(h.vans / top) * 100}%` }} />
                    ))}
                  </div>
                  <div className="mt-1 flex justify-between text-xs text-muted" aria-hidden>
                    <span>midnight</span><span>6am</span><span>noon</span><span>6pm</span><span>midnight</span>
                  </div>
                  <p className="mt-5 font-semibold">Drivers to schedule</p>
                  <ul className="mt-1 text-sm">
                    {d.driver_shifts.map((shift, n) => (
                      <li key={shift.shift} className="flex max-w-xs justify-between py-0.5">
                        <span>{SHIFT_NAMES[n]}</span><strong className="tabular-nums">{shift.drivers}</strong>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted">These are estimates.</p>
        <button type="button" onClick={() => downloadRoster(data, fleet)} className="flex items-center gap-2 rounded-md bg-accent px-4 py-2.5 text-sm font-semibold text-accent-ink outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2">
          <Download size={16} aria-hidden /> Download as spreadsheet
        </button>
      </div>
    </section>
    </>
  );
}
