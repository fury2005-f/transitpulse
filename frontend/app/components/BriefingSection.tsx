"use client";

import { Check } from "lucide-react";
import { useI18n } from "../i18n";
import { Briefing, CHART as c, MIX_KEYS, disclosure, foldMix, mixLabel, panel } from "../lib";

export default function BriefingSection({ briefing, error }: { briefing: Briefing | null; error: string | null }) {
  const { t } = useI18n();
  return (
    <section id="briefing" className="scroll-mt-28 lg:scroll-mt-16" aria-labelledby="briefing-title">
      <h2 id="briefing-title" className="text-xl font-semibold">{t.briefingTitle}</h2>
      <p className="mt-1 text-sm text-ink-2">{t.briefingIntro}</p>

      {error ? (
        <p className="mt-6 text-ink-2">{t.briefingFailed(error)}</p>
      ) : !briefing ? (
        <div className="mt-6 space-y-3" role="status">
          <span className="sr-only">{t.loadingBriefing}</span>
          {[80, 65, 72, 58, 70].map((w) => (
            <div key={w} className="h-4 animate-pulse rounded bg-sunken motion-reduce:animate-none" style={{ width: `${w}%` }} />
          ))}
        </div>
      ) : (
        <>
          <Prepare hubs={briefing.facts.prepare} />
          <details className="mt-5">
            <summary className={disclosure}>
              {t.detail}{briefing.source === "gemini" ? t.detailByGemini : ""}
            </summary>
            <TodayMix mix={briefing.facts.today_mix_pct} />
            <div className={`${panel} mt-4 space-y-3 p-6 font-serif text-base leading-relaxed`}>{renderText(briefing.text)}</div>
          </details>
        </>
      )}
    </section>
  );
}

// "Wed 13, Fri 15: domestic surge ..." / "8月13日（水）: ..." -> the day part is bold so the checklist scans by day.
function splitDay(action: string): [string, string] | null {
  const i = action.indexOf(": ");
  const head = i > 0 ? action.slice(0, i) : "";
  return head && head.length <= 40 && /\d/.test(head) ? [head, action.slice(i + 2)] : null;
}

function Prepare({ hubs }: { hubs: { hub: string; actions: string[] }[] }) {
  const { t, tr } = useI18n();
  return (
    <div className={`${panel} mt-5 p-5`}>
      <h3 className="text-base font-semibold">{t.prepareTitle}</h3>
      <ul className="mt-3 divide-y divide-line">
        {hubs.map(({ hub, actions }) => (
          <li key={hub} className="py-3 first:pt-0 last:pb-0">
            <p className="text-sm font-semibold">{tr(hub)}</p>
            <ul className="mt-1.5 space-y-1.5 text-sm text-ink-2">
              {actions.map((a) => {
                const m = splitDay(a);
                return (
                  <li key={a} className="flex gap-2">
                    <Check size={15} className="mt-0.5 shrink-0 text-accent" aria-hidden />
                    <span>
                      {m ? <><span className="font-semibold text-ink">{m[0]}:</span> {m[1]}</> : a}
                    </span>
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
      </ul>
    </div>
  );
}

function TodayMix({ mix }: { mix: Record<string, number> }) {
  const { t } = useI18n();
  const folded = foldMix(mix, true);
  const shown = MIX_KEYS.filter((k) => folded[k] >= 0.5).sort((a, b) => folded[b] - folded[a]);
  return (
    <div className="mt-5">
      <p className="text-sm font-medium text-ink-2">{t.mixToday}</p>
      <div
        className="mt-2 flex h-3 gap-0.5 overflow-hidden rounded-full"
        role="img"
        aria-label={shown.map((k) => `${mixLabel(k)} ${folded[k].toFixed(1)}%`).join(", ")}
      >
        {shown.map((k) => (
          <span key={k} style={{ width: `${folded[k]}%`, background: c.mix[k] }} />
        ))}
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm tabular-nums text-ink-2">
        {shown.map((k) => (
          <li key={k} className="flex items-center gap-2">
            <span aria-hidden className="block h-2.5 w-2.5 rounded-sm" style={{ background: c.mix[k] }} />
            {mixLabel(k)} {folded[k].toFixed(1)}%
          </li>
        ))}
      </ul>
    </div>
  );
}

export function renderText(text: string) {
  const blocks: React.ReactNode[] = [];
  let list: string[] = [];
  const flush = () => {
    if (list.length)
      blocks.push(
        <ul key={blocks.length} className="list-disc space-y-2 pl-5 marker:text-muted">
          {list.map((item, i) => <li key={i}>{item}</li>)}
        </ul>,
      );
    list = [];
  };
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line || /^(transitpulse )?(morning (operations )?briefing|朝のブリーフィング)/i.test(line.replace(/\*\*/g, ""))) continue;
    const clean = line.replace(/\*\*/g, "").replace(/^#+\s*/, "");
    const bullet = clean.match(/^(?:[-*•]|\d+\.)\s+(.*)$/);
    if (bullet) {
      list.push(bullet[1]);
      continue;
    }
    flush();
    // the simulated-data note is already in the footer
    if (/^(note:\s*)?this is a simulated/i.test(clean)) continue;
    const heading = /^#/.test(line) || /^\*\*[^*]+\*\*:?$/.test(line) || (clean.length < 40 && !/[.!?。！？）)]$/.test(clean));
    blocks.push(
      heading
        ? <h3 key={blocks.length} className="pt-2 font-sans text-sm font-semibold uppercase tracking-wide text-ink-2">{clean.replace(/:$/, "")}</h3>
        : <p key={blocks.length}>{clean}</p>,
    );
  }
  flush();
  return blocks;
}
