/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FiSearch, FiEye, FiLayers, FiCheckCircle, FiClock, FiAlertCircle,
  FiCalendar, FiInbox, FiX,
} from "react-icons/fi";
import { getFinalizationList } from "../../services/api/DFService";
import Pagination from "../../components/common/Pagination";
// Kept because the sheet-review screen shares these styles
import "./DataFinalization.css";

const PAGE_SIZE = 10;
const DETAIL_PATH = "/app/data-finalization";

// Table layout kicks in from xl; below that each sheet is a card.
const GRID = "xl:grid-cols-[3rem_minmax(0,1.8fr)_minmax(0,2fr)_6.5rem_7.5rem_7.5rem_6.5rem]";

const STATUS = {
  Complete: { rail: "bg-emerald-500", pill: "bg-emerald-50 text-emerald-700 ring-emerald-200", dot: "bg-emerald-500" },
  Pending: { rail: "bg-amber-400", pill: "bg-amber-50 text-amber-700 ring-amber-200", dot: "bg-amber-400" },
  Review: { rail: "bg-violet-500", pill: "bg-violet-50 text-violet-700 ring-violet-200", dot: "bg-violet-500" },
};

const TILE_COLORS = [
  "from-[#1047D5] to-[#3969FE]",
  "from-emerald-400 to-teal-600",
  "from-indigo-400 to-violet-600",
  "from-amber-300 to-orange-500",
  "from-sky-400 to-blue-600",
];
const tileFor = (s = "") => TILE_COLORS[[...String(s)].reduce((a, c) => a + c.charCodeAt(0), 0) % TILE_COLORS.length];
const initials = (s = "") => String(s).trim().slice(0, 2).toUpperCase() || "?";

const StatusPill = ({ status }) => {
  const s = STATUS[status] || STATUS.Pending;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${s.pill}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
      {status}
    </span>
  );
};

const DataFinalization = () => {
  const navigate = useNavigate();
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(null); // total tests on the server (null = API did not say)

  // Server-side pagination: every page change asks the API for just that page
  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError("");
    getFinalizationList({ page, range: PAGE_SIZE })
      .then(({ rows, total: count }) => {
        if (!alive) return;
        setList(rows);
        setTotal(count);
      })
      .catch((err) => alive && setError(err?.response?.data?.message || err?.message || "Could not load the list."))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [page]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return list.filter((r) => {
      if (status !== "All" && r.status !== status) return false;
      if (!q) return true;
      return [r.testName, r.username, r.email, r.role].some((v) => String(v).toLowerCase().includes(q));
    });
  }, [list, search, status]);

  const countOf = (s) => list.filter((r) => r.status === s).length;

  // Search and the status filter apply to the page that is on screen (the API only pages).
  const rows = filtered;
  const first = (page - 1) * PAGE_SIZE;
  // If the API sends no total, assume there is a next page while the page comes back full.
  const totalPages = total !== null ? Math.max(1, Math.ceil(total / PAGE_SIZE)) : list.length === PAGE_SIZE ? page + 1 : page;

  const onSearch = (value) => setSearch(value);
  const onFilter = (value) => setStatus(value);

  // The tiles double as the status filter
  const tiles = [
    { key: "All", label: "All sheets", value: total ?? list.length, icon: FiLayers, tone: "from-[#1047D5] to-[#3969FE]", soft: "bg-blue-50 text-blue-600" },
    { key: "Complete", label: "Complete", value: countOf("Complete"), icon: FiCheckCircle, tone: "from-emerald-500 to-teal-500", soft: "bg-emerald-50 text-emerald-600" },
    { key: "Review", label: "Needs review", value: countOf("Review"), icon: FiAlertCircle, tone: "from-violet-500 to-indigo-500", soft: "bg-violet-50 text-violet-600" },
    { key: "Pending", label: "Pending", value: countOf("Pending"), icon: FiClock, tone: "from-amber-400 to-orange-500", soft: "bg-amber-50 text-amber-600" },
  ];

  const openSheet = (r) => navigate(`${DETAIL_PATH}/${r.id}`);

  return (
    <div className="pb-4 font-['outfit']">
      <style>
        {`
          @keyframes dfRowIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
          .df-row-in { animation: dfRowIn 0.45s cubic-bezier(0.16, 1, 0.3, 1) both; }
          @media (prefers-reduced-motion: reduce) { .df-row-in { animation: none; } }
        `}
      </style>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_8px_30px_-12px_rgba(16,71,213,0.15)] sm:p-6">
        {/* Header band */}
        <div className="relative mb-5 overflow-hidden rounded-2xl bg-linear-to-r from-[#EEF3FF] via-white to-[#E6EEFF] p-4 ring-1 ring-inset ring-blue-100 sm:p-5">
          <span aria-hidden className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-blue-400/15 blur-2xl" />
          <span aria-hidden className="pointer-events-none absolute -bottom-20 left-1/3 h-40 w-40 rounded-full bg-indigo-400/10 blur-2xl" />

          <div className="relative flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h3 className="m-0 text-xl font-semibold tracking-wide text-slate-900 sm:text-2xl">Data Finalization</h3>
              <p className="m-0 mt-1 text-sm text-slate-500">Check scanned sheets and finalize their data.</p>
            </div>

            <div className="relative w-full md:w-80">
              <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input
                type="text"
                aria-label="Search scanned sheets"
                className="h-11 w-full rounded-xl border border-white bg-white/90 pl-10 pr-10 text-sm text-slate-700 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                placeholder="Search test, username, role"
                value={search}
                onChange={(e) => onSearch(e.target.value)}
              />
              {search && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => onSearch("")}
                  className="absolute right-2.5 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
                >
                  <FiX size={15} />
                </button>
              )}
            </div>
          </div>

          {/* Status tiles = filters */}
          <div className="relative mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {tiles.map(({ key, label, value, icon: Icon, tone, soft }) => {
              const active = status === key;
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onFilter(key)}
                  className={`relative overflow-hidden rounded-xl bg-white p-3.5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 cursor-pointer sm:p-4 ${
                    active ? "ring-2 ring-blue-500" : "ring-1 ring-slate-100"
                  }`}
                >
                  <span aria-hidden className={`absolute inset-x-0 top-0 h-1 bg-linear-to-r ${tone}`} />
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="m-0 text-xl font-semibold leading-none text-slate-900 sm:text-2xl">{loading ? "-" : value}</p>
                      <p className="m-0 mt-2 text-xs font-medium text-slate-500">{label}</p>
                    </div>
                    <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl sm:h-10 sm:w-10 ${soft}`}>
                      <Icon size={18} />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {error && (
          <div role="alert" className="mb-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            <FiAlertCircle size={16} className="shrink-0" /> {error}
          </div>
        )}

        {/* Column labels (xl+) */}
        {!loading && rows.length > 0 && (
          <div className={`hidden xl:grid ${GRID} gap-4 rounded-xl bg-[#F1F4FC] py-3 pl-6 pr-4 text-[13px] font-semibold tracking-wide text-slate-600`}>
            <span>Sr</span>
            <span>Test name</span>
            <span>User</span>
            <span>Role</span>
            <span>Date</span>
            <span>Status</span>
            <span className="text-right">Action</span>
          </div>
        )}

        {/* Rows */}
        <div className="mt-3 space-y-2.5">
          {loading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-[76px] animate-pulse rounded-xl border border-slate-100 bg-slate-50" />
            ))
          ) : rows.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-slate-200 px-4 py-14 text-center">
              <span className="grid h-12 w-12 place-items-center rounded-full bg-slate-100 text-slate-400">
                <FiInbox size={22} />
              </span>
              <div>
                <p className="m-0 text-sm font-semibold text-slate-700">No scanned sheets found</p>
                <p className="m-0 mt-1 text-sm text-slate-400">
                  {search || status !== "All" ? "Try a different search or status." : "Scanned sheets will show up here."}
                </p>
              </div>
              {(search || status !== "All") && (
                <button
                  type="button"
                  onClick={() => { onSearch(""); onFilter("All"); }}
                  className="rounded-lg border border-blue-600 px-4 py-2 text-xs font-semibold text-blue-600 transition hover:bg-blue-50 cursor-pointer"
                >
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            rows.map((r, i) => {
              const s = STATUS[r.status] || STATUS.Pending;
              return (
                <div
                  key={r.id ?? i}
                  style={{ animationDelay: `${i * 45}ms` }}
                  className={`df-row-in relative grid grid-cols-1 items-center gap-3 overflow-hidden rounded-xl border border-slate-200 bg-white py-4 pl-6 pr-4 transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-[0_10px_24px_-10px_rgba(16,71,213,0.28)] xl:gap-4 ${GRID}`}
                >
                  <span aria-hidden className={`absolute inset-y-0 left-0 w-1.5 ${s.rail}`} />

                  <span className="hidden text-sm font-medium text-slate-400 xl:block">{first + i + 1}</span>

                  {/* Test name (+ status on small screens) */}
                  <div className="flex min-w-0 items-center gap-3">
                    <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-linear-to-br text-sm font-semibold text-white shadow-sm ${tileFor(r.testName)}`}>
                      {initials(r.testName)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <p className="m-0 truncate text-[15px] font-semibold text-slate-900" title={r.testName}>
                          <span className="mr-2 text-xs font-medium text-slate-400 xl:hidden">#{first + i + 1}</span>
                          {r.testName}
                        </p>
                        <span className="shrink-0 xl:hidden"><StatusPill status={r.status} /></span>
                      </div>
                      <p className="m-0 mt-0.5 flex items-center gap-1.5 text-xs text-slate-400 xl:hidden">
                        <FiCalendar size={12} /> {r.date}
                      </p>
                    </div>
                  </div>

                  {/* User */}
                  <div className="flex min-w-0 items-center gap-2.5 rounded-lg bg-slate-50 px-3 py-2 xl:bg-transparent xl:p-0">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-linear-to-br from-slate-200 to-slate-300 text-xs font-semibold text-slate-600">
                      {initials(r.username)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="m-0 truncate text-sm font-medium text-slate-800" title={r.username}>{r.username}</p>
                      <p className="m-0 mt-0.5 truncate text-xs text-slate-400" title={r.email}>{r.email}</p>
                    </div>
                    <span className={`inline-flex shrink-0 rounded-full px-2.5 py-1 text-xs font-medium capitalize ring-1 ring-inset xl:hidden ${
                      String(r.role).toLowerCase() === "admin" ? "bg-indigo-50 text-indigo-700 ring-indigo-200" : "bg-slate-100 text-slate-600 ring-slate-200"
                    }`}>
                      {r.role}
                    </span>
                  </div>

                  {/* Role (xl) */}
                  <div className="hidden xl:block">
                    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium capitalize ring-1 ring-inset ${
                      String(r.role).toLowerCase() === "admin" ? "bg-indigo-50 text-indigo-700 ring-indigo-200" : "bg-slate-100 text-slate-600 ring-slate-200"
                    }`}>
                      {r.role}
                    </span>
                  </div>

                  {/* Date (xl) */}
                  <div className="hidden items-center gap-2 text-sm text-slate-600 xl:flex">
                    <FiCalendar size={14} className="shrink-0 text-blue-500" /> {r.date}
                  </div>

                  {/* Status (xl) */}
                  <div className="hidden xl:block"><StatusPill status={r.status} /></div>

                  {/* Action */}
                  <div className="flex justify-end border-t border-slate-100 pt-3 xl:border-0 xl:pt-0">
                    <button
                      type="button"
                      onClick={() => openSheet(r)}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-linear-to-r from-[#1047D5] to-[#3969FE] px-4 py-2 text-xs font-semibold tracking-wide text-white shadow-sm shadow-blue-600/20 transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 cursor-pointer sm:w-auto"
                    >
                      <FiEye size={14} /> View
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer / pagination */}
        <div className="mt-6 flex flex-col items-center justify-between gap-3 sm:flex-row">
          <span className="text-xs text-slate-500">
            {rows.length === 0
              ? "Showing 0 scanned sheets"
              : `Showing ${first + 1}-${first + rows.length}${total !== null ? ` of ${total}` : ""} scanned sheets`}
          </span>

          {totalPages > 1 && (
            <Pagination totalPages={totalPages} currentPage={page} onPageChange={setPage} className="my-0" />
          )}
        </div>
      </div>
    </div>
  );
};

export default DataFinalization;