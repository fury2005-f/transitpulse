const LINKS = [
  ["/", "This week"],
  ["/chat", "Ask a question"],
  ["/data", "Data"],
];

export default function TopBar() {
  return (
    <header className="sticky top-0 z-50 border-b border-line bg-surface text-ink">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 px-4 py-2.5 sm:px-6 lg:px-10">
        <a href="/" className="font-display text-xl font-bold outline-none focus-visible:ring-2 focus-visible:ring-accent">
          TransitPulse Shuttles
        </a>
        <nav aria-label="Sections" className="flex flex-wrap items-center">
          {LINKS.map(([href, label]) => (
            <a key={href} href={href} className="rounded px-3 py-1.5 text-sm font-semibold outline-none hover:bg-sunken focus-visible:ring-2 focus-visible:ring-accent">
              {label}
            </a>
          ))}
        </nav>
      </div>
    </header>
  );
}
