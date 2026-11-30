"use client";

import { useEffect, useRef, useState } from "react";
import BriefingSection from "./components/BriefingSection";
import Footer from "./components/Footer";
import ForecastChart from "./components/ForecastChart";
import GroupImpact from "./components/GroupImpact";
import LocationPicker from "./components/LocationPicker";
import SituationHero from "./components/SituationHero";
import TopBar from "./components/TopBar";
import WeekStrip from "./components/WeekStrip";
import WhoIsComing from "./components/WhoIsComing";
import { Lang, ScenarioNote, useI18n } from "./i18n";
import { ARRIVAL_HUB, Actuals, Briefing, Cascade, Forecast, LOCATIONS, LocationId, addDays, dayLoads, focusDay, getJSON } from "./lib";

type ByLocation<T> = Record<LocationId, T>;
const isLocation = (v: string | null): v is LocationId => LOCATIONS.some((l) => l.id === v);

export default function Page() {
  const { t, lang } = useI18n();
  const [location, setLocation] = useState<LocationId>(ARRIVAL_HUB);
  const [day, setDay] = useState<string | null>(null);
  const [forecasts, setForecasts] = useState<ByLocation<Forecast> | null>(null);
  const [actuals, setActuals] = useState<ByLocation<Actuals> | null>(null);
  const [dataError, setDataError] = useState<string | null>(null);
  const [briefings, setBriefings] = useState<Partial<Record<Lang, Briefing>>>({});
  const loaded = useRef(new Set<Lang>());
  const briefing = briefings[lang] ?? null;
  const [briefingError, setBriefingError] = useState<string | null>(null);
  const [cascade, setCascade] = useState<Cascade | null>(null);
  const [cascadeError, setCascadeError] = useState<string | null>(null);
  const [groupDay, setGroupDay] = useState<string | null>(null);

  // A "Needs attention" item opens its day in Group Impact and in the forecast explorer, then scrolls there.
  function openDay(date: string) {
    setGroupDay(date);
    setDay(date);
    requestAnimationFrame(() => document.getElementById("group")?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    }));
  }

  useEffect(() => {
    // ?loc=gotemba&day=2025-08-16 opens the explorer on that view, so a view can be shared as a link.
    const q = new URLSearchParams(window.location.search);
    const loc = q.get("loc");
    if (isLocation(loc)) setLocation(loc);
    if (q.get("day")) setDay(q.get("day"));

    // All four locations load once, so switching locations and days is instant.
    (async () => {
      const fs = await Promise.all(LOCATIONS.map((l) => getJSON<Forecast>(`/api/forecast?location=${l.id}&days=7`)));
      const start = fs[0].today;
      const as = await Promise.all(
        LOCATIONS.map((l) => getJSON<Actuals>(`/api/actuals?location=${l.id}&start=${start}&end=${addDays(start, 6)}`)),
      );
      setForecasts(Object.fromEntries(fs.map((f) => [f.location, f])) as ByLocation<Forecast>);
      setActuals(Object.fromEntries(as.map((a) => [a.location, a])) as ByLocation<Actuals>);
    })().catch((e: Error) => setDataError(e.message));

    getJSON<Cascade>("/api/group-impact").then(setCascade).catch((e: Error) => setCascadeError(e.message));
  }, []);

  // The visible language loads first, then the other one in the background, so switching is instant.
  useEffect(() => {
    let current = true;
    const load = (l: Lang) =>
      getJSON<Briefing>(`/api/briefing?lang=${l}`).then((b) => {
        loaded.current.add(l); // stored even if the language changed meanwhile: each result has its own slot
        setBriefings((all) => ({ ...all, [l]: b }));
      });
    setBriefingError(null);
    (loaded.current.has(lang) ? Promise.resolve() : load(lang))
      .then(() => {
        const other: Lang = lang === "ja" ? "en" : "ja";
        if (current && !loaded.current.has(other)) load(other).catch(() => {});
      })
      .catch((e: Error) => { if (current) setBriefingError(e.message); });
    return () => { current = false; };
  }, [lang]);

  const forecast = forecasts?.[location];
  const validDay = day && forecast?.daily.some((d) => d.date === day) ? day : null;
  const selectedDay = validDay ?? forecast?.today;

  // Sections render only after the data loads, so a link like /#group can't scroll on first paint. Do it now.
  const ready = Boolean(forecasts && actuals);
  useEffect(() => {
    if (ready && window.location.hash) document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
  }, [ready]);

  useEffect(() => {
    if (!forecast) return;
    const q = new URLSearchParams({ loc: location, ...(validDay ? { day: validDay } : {}) });
    window.history.replaceState(null, "", `?${q}${window.location.hash}`);
  }, [forecast, location, validDay]);

  return (
    <div className="min-h-screen">
      <TopBar />
      <ScenarioNote />
      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
        {dataError ? (
          <ApiProblem message={dataError} />
        ) : !forecasts || !actuals || !forecast || !selectedDay ? (
          <div className="min-h-[80vh] py-12" role="status">
            <span className="sr-only">{t.loadingForecast}</span>
            <div className="h-10 w-2/3 animate-pulse rounded bg-sunken motion-reduce:animate-none" />
            <div className="mt-4 h-5 w-1/2 animate-pulse rounded bg-sunken motion-reduce:animate-none" />
            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {LOCATIONS.map((l) => <div key={l.id} className="h-36 animate-pulse rounded-xl bg-sunken motion-reduce:animate-none" />)}
            </div>
          </div>
        ) : (
          <>
            <SituationHero
              forecasts={LOCATIONS.map((l) => forecasts[l.id])}
              cascade={cascade}
              surges={briefing?.facts.surges}
              surgesError={briefingError}
              aside={<BriefingSection briefing={briefing} error={briefingError} />}
              onPickDay={openDay}
            />
            <GroupImpact
              data={cascade}
              error={cascadeError}
              focusDate={cascade ? focusDay(dayLoads(LOCATIONS.map((l) => forecasts[l.id]), cascade)).date : undefined}
              selectedDate={groupDay}
              onSelectDate={setGroupDay}
            />

            <section id="forecast" className="section-divide scroll-mt-28 py-10 lg:scroll-mt-16" aria-labelledby="forecast-title">
              <h2 id="forecast-title" className="text-2xl font-bold tracking-tight">{t.exploreTitle}</h2>
              <p className="mt-2 max-w-prose text-ink-2">{t.exploreIntro}</p>
              <LocationPicker location={location} onSelect={setLocation} />
              <WeekStrip
                forecast={forecast}
                selected={selectedDay}
                onSelect={setDay}
                businessesOver={location === ARRIVAL_HUB && cascade
                  ? Object.fromEntries(cascade.days.map((d) => [d.date, d.segments.filter((s) => s.capacity_pct >= 100).length]))
                  : undefined}
              />
              <WhoIsComing forecast={forecast} day={selectedDay} />
              <ForecastChart forecast={forecast} actuals={actuals[location]} selected={selectedDay} />
            </section>
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}

function ApiProblem({ message }: { message: string }) {
  const { t } = useI18n();
  return (
    <div className="py-16" role="alert">
      <h1 className="font-serif text-3xl font-semibold">{t.forecastFailed}</h1>
      <p className="mt-3 text-ink-2">{message}</p>
      <p className="mt-6 text-sm text-ink-2">{t.startBackend}</p>
      <pre className="mt-2 w-fit max-w-full overflow-x-auto rounded-lg bg-sunken p-3 font-mono text-sm">.venv\Scripts\python -m uvicorn main:app</pre>
    </div>
  );
}
