"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { CalendarDays, Database, LayoutDashboard, MessageSquare, PanelLeftClose, PanelLeftOpen } from "lucide-react";

const LINKS = [
  { href: "/", label: "This week", Icon: LayoutDashboard },
  { href: "/#days", label: "Day by day", Icon: CalendarDays },
  { href: "/chat", label: "Ask a question", Icon: MessageSquare },
  { href: "/data", label: "Data", Icon: Database },
];

// A left column on wide screens, a top strip on phones. It can be closed, and stays closed on the next visit.
export default function Sidebar({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(true);
  useEffect(() => { setOpen(localStorage.getItem("sidebar") !== "closed"); }, []);
  const toggle = () => {
    localStorage.setItem("sidebar", open ? "closed" : "open");
    setOpen(!open);
  };
  return (
    <>
    {!open && (
      <aside className="bg-ink p-2 text-white lg:fixed lg:inset-y-0 lg:left-0 lg:w-14 lg:border-r lg:border-white/15">
        <button type="button" onClick={toggle} aria-label="Open sidebar" aria-expanded={false} className="rounded-md p-2 outline-none hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white">
          <PanelLeftOpen size={20} aria-hidden />
        </button>
      </aside>
    )}
    {open && (
    <aside className="bg-ink text-white lg:fixed lg:inset-y-0 lg:left-0 lg:w-56 lg:border-r lg:border-white/15">
      <button type="button" onClick={toggle} aria-label="Close sidebar" aria-expanded className="float-right m-2 rounded-md p-2 text-white/80 outline-none hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white">
        <PanelLeftClose size={20} aria-hidden />
      </button>
      <a href="/" className="block px-5 pb-2 pt-4 font-display text-xl font-bold outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white lg:clear-right lg:pb-6 lg:pt-1">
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
    )}
    <div className={open ? "lg:pl-56" : "lg:pl-14"}>{children}</div>
    </>
  );
}
