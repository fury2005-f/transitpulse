"use client";

import { Database, MessageSquare } from "lucide-react";
import { LangToggle, useI18n } from "../i18n";

const link =
  "flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-sm text-ink-2 outline-none transition-colors duration-150 hover:bg-sunken hover:text-ink focus-visible:ring-2 focus-visible:ring-accent";

export default function TopBar() {
  const { t } = useI18n();
  const sections = [
    ["#today", t.nav.week],
    ["#briefing", t.nav.briefing],
    ["#group", t.nav.group],
    ["#forecast", t.nav.forecast],
  ] as const;
  const pages = [
    ["/chat", t.nav.ai, MessageSquare],
    ["/data", t.nav.data, Database],
  ] as const;

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-page">
      <div className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-2 sm:px-6 lg:flex-row lg:items-center lg:gap-4 lg:px-10 lg:py-3">
        <div className="flex items-center justify-between gap-3 lg:mr-auto">
          <a href="/" className="flex w-fit items-center gap-2.5 rounded py-1 outline-none focus-visible:ring-2 focus-visible:ring-accent">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-accent text-xs font-bold text-accent-ink">TP</span>
            <span className="text-base font-semibold tracking-tight">TransitPulse</span>
            <span className="hidden whitespace-nowrap text-sm text-muted sm:inline lg:hidden xl:inline">{t.corridor}</span>
          </a>
          <span className="lg:hidden"><LangToggle /></span>
        </div>
        <nav aria-label={t.sections} className="scroll-x -mx-4 flex items-center gap-1 px-3 lg:mx-0 lg:px-0">
          {sections.map(([href, label]) => (
            <a key={href} href={href} className={link}>{label}</a>
          ))}
          <span aria-hidden className="mx-1 h-5 w-px shrink-0 bg-line" />
          {pages.map(([href, label, Icon]) => (
            <a key={href} href={href} className={`${link} font-medium text-ink`}>
              <Icon size={15} className="text-accent" aria-hidden />
              {label}
            </a>
          ))}
        </nav>
        <span className="hidden lg:block"><LangToggle /></span>
      </div>
    </header>
  );
}
