"use client";

import { usePathname } from "next/navigation";
import { CalendarDays, Database, LayoutDashboard, MessageSquare } from "lucide-react";

const LINKS = [
  { href: "/", label: "This week", Icon: LayoutDashboard },
  { href: "/#days", label: "Day by day", Icon: CalendarDays },
  { href: "/chat", label: "Ask a question", Icon: MessageSquare },
  { href: "/data", label: "Data", Icon: Database },
];

// A left column on wide screens, a top strip on phones.
export default function Sidebar() {
  const path = usePathname();
  return (
    <aside className="bg-ink text-white lg:fixed lg:inset-y-0 lg:left-0 lg:w-56 lg:border-r lg:border-white/15">
      <a href="/" className="block px-5 pb-2 pt-4 font-display text-xl font-bold outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white lg:pb-6 lg:pt-7">
        TransitPulse Shuttles
      </a>
      <nav aria-label="Sections" className="flex flex-wrap gap-1 px-2 pb-2 lg:flex-col lg:px-3">
        {LINKS.map(({ href, label, Icon }) => (
          <a
            key={href}
            href={href}
            aria-current={path === href ? "page" : undefined}
            className={`flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-white ${
              path === href ? "bg-white text-ink" : "text-white/85 hover:bg-white/10"
            }`}
          >
            <Icon size={17} aria-hidden />
            {label}
          </a>
        ))}
      </nav>
    </aside>
  );
}
