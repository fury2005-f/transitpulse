"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, ChevronLeft, ChevronRight, Database, Search } from "lucide-react";
import { countryName, getJSON } from "../lib";
import { LangToggle, ScenarioNote, useI18n } from "../i18n";

type TableMeta = { id: string; label: string; desc: string; row_count: number; limit: number };
type TablesResponse = { tables: TableMeta[]; today: string };
type RowsResponse = { table: string; columns: string[]; rows: (string | number | null)[][]; total: number; offset: number; limit: number };

const PAGE_SIZE = 50;
const HAS_DATE = new Set(["ridership", "weather", "holidays"]);

// Columns whose values are names the UI translates (numbers stay as they are).
const TRANSLATED_COLUMNS = new Set(["location", "holiday_name", "name", "preferred_services"]);

export default function DataPage() {
  const { t, tr, lang } = useI18n();
  function cellText(column: string, cell: string | number | null) {
    if (cell === null) return "—";
    if (typeof cell !== "string") return cell;
    if (lang === "ja" && (column === "nationality" || column === "country")) return countryName(cell);
    return TRANSLATED_COLUMNS.has(column) ? tr(cell) : cell;
  }
  const [tables, setTables] = useState<TableMeta[] | null>(null);
  const [today, setToday] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [data, setData] = useState<RowsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [tablesError, setTablesError] = useState<string | null>(null);
  const [rowsError, setRowsError] = useState<string | null>(null);
  const [offset, setOffset] = useState(0);

  const [year, setYear] = useState("");
  const [month, setMonth] = useState("");
  const [day, setDay] = useState("");
  const [activeFilter, setActiveFilter] = useState<{ from: string; to: string } | null>(null);

  function loadTables() {
    setTablesError(null);
    getJSON<TablesResponse>("/api/data/tables")
      .then((r) => {
        setTables(r.tables);
        setToday(r.today);
      })
      .catch((e: Error) => setTablesError(e.message));
  }

  useEffect(loadTables, []);

  function buildDateRange() {
    if (!year) return null;
    const y = year;
    if (month && day) {
      const d = `${y}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
      return { from: d, to: d };
    }
    if (month) {
      const m = month.padStart(2, "0");
      const nextMonth = Number(month) === 12 ? `${Number(y) + 1}-01-01` : `${y}-${String(Number(month) + 1).padStart(2, "0")}-01`;
      return { from: `${y}-${m}-01`, to: nextMonth };
    }
    return { from: `${y}-01-01`, to: `${Number(y) + 1}-01-01` };
  }

  async function loadTable(id: string, off = 0, filter?: { from: string; to: string } | null) {
    setSelected(id);
    setOffset(off);
    setLoading(true);
    const f = filter !== undefined ? filter : activeFilter;
    let url = `/api/data/${id}?offset=${off}&limit=${PAGE_SIZE}`;
    if (f && HAS_DATE.has(id)) {
      url += `&date_from=${f.from}&date_to=${f.to}`;
    }
    setRowsError(null);
    try {
      setData(await getJSON<RowsResponse>(url));
    } catch (e) {
      setRowsError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  function handleSearch() {
    if (!selected) return;
    const range = buildDateRange();
    setActiveFilter(range);
    setOffset(0);
    loadTable(selected, 0, range);
  }

  function clearFilter() {
    setYear("");
    setMonth("");
    setDay("");
    setActiveFilter(null);
    if (selected) loadTable(selected, 0, null);
  }

  function selectTable(id: string) {
    setActiveFilter(null);
    setYear("");
    setMonth("");
    setDay("");
    loadTable(id, 0, null);
  }


  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-50 border-b border-line bg-page">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3 sm:px-6 lg:px-10">
          <a href="/" aria-label={t.backToDashboard} className="flex min-h-11 items-center gap-2 rounded text-sm text-ink-2 outline-none transition-colors hover:text-ink focus-visible:ring-2 focus-visible:ring-accent">
            <ArrowLeft size={16} aria-hidden />
            <span className="hidden sm:inline">{t.dashboard}</span>
          </a>
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-accent text-xs font-bold text-accent-ink">TP</span>
            <span className="text-base font-semibold tracking-tight">{t.dataExplorer}</span>
          </div>
          <span className="ml-auto"><LangToggle /></span>
        </div>
      </header>
      <ScenarioNote />

      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-10">
        <div className="mb-2 flex items-center gap-3">
          <Database size={24} className="text-accent" />
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{t.trainingData}</h1>
        </div>
        <p className="max-w-prose text-ink-2">
          {t.dataIntro(today || null)}
        </p>

        {tablesError ? (
          <div className="mt-8" role="alert">
            <p className="text-ink-2">{t.tablesFailed(tablesError)}</p>
            <button
              type="button"
              onClick={loadTables}
              className="mt-3 h-10 rounded-lg bg-accent px-4 text-sm font-medium text-accent-ink outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
            >
              {t.tryAgain}
            </button>
          </div>
        ) : !tables ? (
          <div className="mt-8 h-10 w-64 animate-pulse rounded bg-sunken motion-reduce:animate-none" role="status">
            <span className="sr-only">{t.loadingTables}</span>
          </div>
        ) : (
          <>
            <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {tables.map((table) => (
                <button
                  key={table.id}
                  onClick={() => selectTable(table.id)}
                  className={`glass rounded-xl p-4 text-left outline-none transition-all duration-200 hover:!border-accent hover:shadow-sm focus-visible:ring-2 focus-visible:ring-accent ${selected === table.id ? "!border-accent ring-1 ring-accent" : ""}`}
                >
                  <span className="font-semibold">{tr(table.label)}</span>
                  <span className="ml-2 text-sm text-ink-2">{t.rows(table.row_count.toLocaleString())}</span>
                  <p className="mt-1 text-sm text-ink-2">{tr(table.desc)}</p>
                </button>
              ))}
            </div>

            {rowsError && (
              <div className="mt-8" role="alert">
                <p className="text-ink-2">{t.rowsFailed(rowsError)}</p>
                <button
                  type="button"
                  onClick={() => selected && loadTable(selected, offset)}
                  className="mt-3 h-10 rounded-lg bg-accent px-4 text-sm font-medium text-accent-ink outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
                >
                  {t.tryAgain}
                </button>
              </div>
            )}

            {data && !rowsError && (
              <div className="mt-8">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <h2 className="text-lg font-semibold">{tr(tables.find((x) => x.id === selected)?.label ?? "")}</h2>
                  <span className="text-sm text-ink-2">
                    {data.total === 0 ? t.noRows : t.rangeOf(offset + 1, Math.min(offset + data.rows.length, data.total), data.total.toLocaleString())}
                  </span>
                </div>

                {selected && HAS_DATE.has(selected) && (
                  <div className="mt-4 flex flex-wrap items-end gap-3">
                    <div>
                      <label htmlFor="filter-year" className="mb-1 block text-xs font-medium text-ink-2">{t.year}</label>
                      <select
                        id="filter-year"
                        value={year}
                        onChange={(e) => setYear(e.target.value)}
                        className="h-10 rounded-lg glass px-3 text-sm outline-none focus-visible:!border-accent focus-visible:ring-2 focus-visible:ring-accent/20"
                      >
                        <option value="">{t.all}</option>
                        <option value="2024">2024</option>
                        <option value="2025">2025</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="filter-month" className="mb-1 block text-xs font-medium text-ink-2">{t.month}</label>
                      <select
                        id="filter-month"
                        value={month}
                        onChange={(e) => setMonth(e.target.value)}
                        disabled={!year}
                        className="h-10 rounded-lg glass px-3 text-sm outline-none disabled:opacity-40 focus-visible:!border-accent focus-visible:ring-2 focus-visible:ring-accent/20"
                      >
                        <option value="">{t.all}</option>
                        {t.months.map((m, i) => (
                          <option key={m} value={String(i + 1)}>{m}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="filter-day" className="mb-1 block text-xs font-medium text-ink-2">{t.dayFilter}</label>
                      <select
                        id="filter-day"
                        value={day}
                        onChange={(e) => setDay(e.target.value)}
                        disabled={!year || !month}
                        className="h-10 rounded-lg glass px-3 text-sm outline-none disabled:opacity-40 focus-visible:!border-accent focus-visible:ring-2 focus-visible:ring-accent/20"
                      >
                        <option value="">{t.all}</option>
                        {Array.from({ length: 31 }, (_, i) => (
                          <option key={i + 1} value={String(i + 1)}>{i + 1}</option>
                        ))}
                      </select>
                    </div>
                    <button
                      onClick={handleSearch}
                      disabled={!year}
                      className="flex h-10 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-medium text-accent-ink outline-none transition-opacity hover:opacity-90 disabled:opacity-30 focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
                    >
                      <Search size={14} aria-hidden />
                      {t.search}
                    </button>
                    {activeFilter && (
                      <button
                        onClick={clearFilter}
                        className="h-10 rounded-lg glass px-4 text-sm outline-none transition-colors hover:!border-accent focus-visible:ring-2 focus-visible:ring-accent"
                      >
                        {t.clear}
                      </button>
                    )}
                    {activeFilter && (
                      <span className="text-sm text-ink-2">
                        {t.showing(activeFilter.from, activeFilter.from !== activeFilter.to ? activeFilter.to : null)}
                      </span>
                    )}
                  </div>
                )}

                <div className="mt-4 overflow-x-auto rounded-xl glass">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-line">
                        {data.columns.map((c) => (
                          <th key={c} className="whitespace-nowrap px-4 py-3 font-semibold text-ink-2">{tr(c)}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {loading ? (
                        <tr><td colSpan={data.columns.length} className="px-4 py-8 text-center text-ink-2">{t.loading}</td></tr>
                      ) : data.rows.length === 0 ? (
                        <tr><td colSpan={data.columns.length} className="px-4 py-8 text-center text-ink-2">{t.noMatch}</td></tr>
                      ) : (
                        data.rows.map((row, i) => (
                          <tr key={i} className="border-b border-line/50 transition-colors hover:bg-sunken/30">
                            {row.map((cell, j) => (
                              <td key={j} className="whitespace-nowrap px-4 py-2.5 tabular-nums">
                                {cellText(data.columns[j], cell)}
                              </td>
                            ))}
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {data.total > PAGE_SIZE && (
                  <div className="mt-4 flex items-center justify-center gap-2">
                    <button
                      onClick={() => loadTable(selected!, offset - PAGE_SIZE)}
                      disabled={offset === 0}
                      aria-label={t.prevPage}
                      className="glass rounded-lg px-3 py-2 text-sm outline-none transition-colors hover:!border-accent disabled:opacity-30 focus-visible:ring-2 focus-visible:ring-accent"
                    >
                      <ChevronLeft size={16} aria-hidden />
                    </button>
                    <span className="text-sm text-ink-2">
                      {t.page(Math.floor(offset / PAGE_SIZE) + 1, Math.ceil(data.total / PAGE_SIZE))}
                    </span>
                    <button
                      onClick={() => loadTable(selected!, offset + PAGE_SIZE)}
                      disabled={offset + PAGE_SIZE >= data.total}
                      aria-label={t.nextPage}
                      className="glass rounded-lg px-3 py-2 text-sm outline-none transition-colors hover:!border-accent disabled:opacity-30 focus-visible:ring-2 focus-visible:ring-accent"
                    >
                      <ChevronRight size={16} aria-hidden />
                    </button>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
