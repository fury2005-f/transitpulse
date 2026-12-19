"use client";

import { useEffect, useState } from "react";
import BriefingSection from "./components/BriefingSection";
import DispatchBoard from "./components/DispatchBoard";
import Footer from "./components/Footer";
import ForecastChart from "./components/ForecastChart";
import LocationPicker from "./components/LocationPicker";
import TopBar from "./components/TopBar";
import WhoIsComing from "./components/WhoIsComing";
import { Actuals, Briefing, Fleet, Forecast, LOCATIONS, LocationId, addDays, getJSON } from "./lib";

type ByLocation<T> = Record<LocationId, T>;

export default function Page() {
  const [location, setLocation] = useState<LocationId>("t2_international");
  const [day, setDay] = useState(0);
  const [fleet, setFleet] = useState<Fleet | null>(null);
  const [forecasts, setForecasts] = useState<ByLocation<Forecast> | null>(null);
  const [actuals, setActuals] = useState<ByLocation<Actuals> | null>(null);
  const [dataError, setDataError] = useState<string | null>(null);
  const [briefing, setBriefing] = useState<Briefing | null>(null);
  const [briefingError, setBriefingError] = useState<string | null>(null);

  useEffect(() => {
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

    getJSON<Fleet>("/api/fleet")
      .then((f) => {
        setFleet(f);
        const peaks = f.days.map((d) => d.peak_vans);
        setDay(peaks.indexOf(Math.max(...peaks))); // open on the hardest day
      })
      .catch((e: Error) => setDataError(e.message));

    getJSON<Briefing>("/api/briefing").then(setBriefing).catch((e: Error) => setBriefingError(e.message));
  }, []);

  const forecast = forecasts?.[location];
  const selectedDay = fleet?.days[day]?.date;

  return (
    <div className="min-h-screen">
      <TopBar />
      <main>
        {dataError ? (
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10"><ApiProblem message={dataError} /></div>
        ) : !fleet || !forecasts || !actuals || !forecast || !selectedDay ? (
          <div className="bg-ink py-16" aria-label="Loading this week's forecast">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
              <div className="h-12 w-3/4 animate-pulse rounded bg-white/10 motion-reduce:animate-none" />
              <div className="mt-4 h-5 w-1/2 animate-pulse rounded bg-white/10 motion-reduce:animate-none" />
              <div className="mt-8 h-64 animate-pulse rounded-2xl bg-white/10 motion-reduce:animate-none" />
            </div>
          </div>
        ) : (
          <>
            <DispatchBoard data={fleet} day={day} onDay={setDay} />
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
            <details className="group section-divide py-5">
              <summary className="cursor-pointer font-display text-2xl font-semibold outline-none focus-visible:ring-2 focus-visible:ring-accent"><span aria-hidden className="inline-block w-6 group-open:hidden">+</span><span aria-hidden className="hidden w-6 group-open:inline-block">&minus;</span>Read this morning&apos;s summary</summary>
              <BriefingSection briefing={briefing} error={briefingError} />
            </details>

            <details className="group section-divide py-5">
              <summary className="cursor-pointer font-display text-2xl font-semibold outline-none focus-visible:ring-2 focus-visible:ring-accent"><span aria-hidden className="inline-block w-6 group-open:hidden">+</span><span aria-hidden className="hidden w-6 group-open:inline-block">&minus;</span>Where the passengers are, and who they are</summary>
              <LocationPicker location={location} onSelect={setLocation} />
              <div className="grid gap-x-12 lg:grid-cols-2 [&>*]:min-w-0">
                <WhoIsComing forecast={forecast} day={selectedDay} />
                <ForecastChart forecast={forecast} actuals={actuals[location]} />
              </div>
            </details>
            </div>
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}

function ApiProblem({ message }: { message: string }) {
  return (
    <div className="py-16" role="alert">
      <h1 className="font-display text-3xl font-semibold">The forecast could not be loaded</h1>
      <p className="mt-3 text-ink-2">{message}</p>
      <p className="mt-6 text-sm text-ink-2">Start the backend from the backend folder, then reload this page:</p>
      <pre className="mt-2 w-fit max-w-full overflow-x-auto rounded-lg bg-sunken p-3 font-mono text-sm">.venv\Scripts\python -m uvicorn main:app</pre>
    </div>
  );
}
