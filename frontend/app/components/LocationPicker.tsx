"use client";

import { useI18n } from "../i18n";
import { LOCATIONS, LocationId } from "../lib";

// The hubs drawn in corridor order: Shinjuku -> Otsuki -> Kawaguchiko on the main line (highway bus, then the
// Fujikyuko Line), and Gotemba / Lake Yamanaka as a dashed bus branch off Kawaguchiko.
export default function LocationPicker({ location, onSelect }: { location: LocationId; onSelect: (id: LocationId) => void }) {
  const { t } = useI18n();
  return (
    <div className="mt-8">
      <div role="group" aria-label={t.hubGroup} className="relative grid grid-cols-4">
        <span aria-hidden className="route-line absolute left-[12.5%] right-[37.5%] top-[11px] h-1 rounded-full bg-route" />
        <span aria-hidden className="absolute left-[62.5%] right-[12.5%] top-[11px] border-t-4 border-dashed border-route/70" />
        {LOCATIONS.map((l) => {
          const on = l.id === location;
          return (
            <button
              key={l.id}
              type="button"
              aria-pressed={on}
              onClick={() => onSelect(l.id)}
              className="group relative flex min-h-11 flex-col items-center gap-1.5 rounded-md px-1 pb-1 text-center outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <span
                className={`mb-0.5 block h-[26px] w-[26px] rounded-full border-4 border-route transition-colors ${
                  on ? "bg-route" : "bg-page group-hover:bg-sunken"
                }`}
              />
              <span className={`text-sm leading-tight sm:text-base ${on ? "font-semibold text-ink" : "text-ink-2 group-hover:text-ink"}`}>
                {t.hubShort[l.id]}
              </span>
              <span className="hidden text-xs leading-tight text-muted sm:block">{t.hubRole[l.id]}</span>
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-xs text-muted">{t.routeLegend}</p>
    </div>
  );
}
