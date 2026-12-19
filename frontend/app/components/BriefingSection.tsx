import { Sparkles } from "lucide-react";
import { Briefing } from "../lib";

export default function BriefingSection({ briefing, error }: { briefing: Briefing | null; error: string | null }) {
  if (error) return <p className="mt-5 text-ink-2">The summary could not be loaded: {error}</p>;
  if (!briefing) return <p className="mt-5 text-ink-2">Writing the summary…</p>;
  return (
    <div className="mt-5 rounded-xl glass p-6 leading-relaxed sm:p-8">
      <div className="gap-12 lg:columns-2 [&_h3]:break-after-avoid [&_li]:break-inside-avoid [&_p]:mb-3 [&_ul]:mb-4">
        {renderText(briefing.text)}
      </div>
      <p className="mt-4 flex items-center gap-1.5 text-sm text-muted">
        {briefing.source === "gemini" ? (<><Sparkles size={14} aria-hidden /> Written by AI. Its numbers are checked against the data.</>) : "Written from the forecast."}
      </p>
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
    if (!line || /^(transitpulse )?morning (operations )?briefing/i.test(line.replace(/\*\*/g, ""))) continue;
    const clean = line.replace(/\*\*/g, "").replace(/^#+\s*/, "");
    const bullet = clean.match(/^(?:[-*•]|\d+\.)\s+(.*)$/);
    if (bullet) {
      list.push(bullet[1]);
      continue;
    }
    flush();
    const heading = /^#/.test(line) || /^\*\*[^*]+\*\*:?$/.test(line) || (clean.length < 40 && !/[.!?]$/.test(clean));
    blocks.push(
      heading ? <h3 key={blocks.length} className="pt-2 font-semibold">{clean.replace(/:$/, "")}</h3> : <p key={blocks.length}>{clean}</p>,
    );
  }
  flush();
  return blocks;
}
