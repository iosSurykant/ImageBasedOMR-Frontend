import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FiEye, FiSearch, FiDownload, FiArrowLeft, FiUsers, FiAward, FiTrendingUp,
  FiMaximize2, FiX, FiInbox, FiFileText, FiBarChart2,
} from "react-icons/fi";
import Pagination from "../../components/common/Pagination";
import { buildImageUrl } from "../../components/common/buildImageUrl";

const BACK_PATH = "/app/result-generation";
const PAGE_SIZE = 10;

const IMG_VALUE = /(wFileManager|\.(jpe?g|png|webp)$)/i;
const IMG_HEADER = /(image|img|path|sheet|file)/i;

const findImageColumn = (headers, rows) => {
  const sample = rows.slice(0, 5);
  return (
    headers.find((h) => sample.some((r) => IMG_VALUE.test(String(r[h] ?? "")))) ||
    headers.find((h) => IMG_HEADER.test(h) && sample.some((r) => r[h])) ||
    null
  );
};

const STAT_TESTS = {
  total: /total.*(mark|score)|^total$|obtained|^score$/i,
  correct: /^(total[\s_-]*)?(correct|right)$/i,
  wrong: /^(total[\s_-]*)?(wrong|incorrect)$/i,
  percent: /percent|%/i,
  grade: /grade/i,
};

const STAT_CARDS = [
  ["total", "Total Marks"],
  ["correct", "Correct"],
  ["wrong", "Wrong"],
  ["percent", "Percent"],
  ["grade", "Grade"],
];

const STAT_TONES = {
  total: "bg-blue-50 text-blue-700",
  correct: "bg-emerald-50 text-emerald-700",
  wrong: "bg-rose-50 text-rose-600",
  percent: "bg-indigo-50 text-indigo-700",
  grade: "bg-amber-50 text-amber-700",
};

const parseSubjectColumn = (h) => {
  let m = h.match(/^(.+?)[\s_-]+(correct|wrong|incorrect|marks?)$/i);
  let name;
  let kind;
  if (m) {
    [, name, kind] = m;
  } else {
    m = h.match(/^(correct|wrong|incorrect|marks?)[\s_-]+(.+)$/i);
    if (!m) return null;
    [, kind, name] = m;
  }
  if (/^total$/i.test(name)) return null;
  const k = kind.toLowerCase();
  return { name, kind: k.startsWith("c") ? "correct" : k.startsWith("m") ? "marks" : "wrong" };
};

const isQuestionCol = (h) => /^q\d+$/i.test(h.trim());
const isIdCol = (h) => /^(id|sr)$/i.test(h.trim());

const LABELS = { username: "Username", livetime: "LiveTime" };
const labelFor = (h) => LABELS[h.trim().toLowerCase()] || h;

const fmt = (v) => {
  if (v === "" || v == null) return v;
  const n = Number(v);
  return Number.isFinite(n) && String(v).includes(".") ? String(Math.round(n * 100) / 100) : v;
};

const statValue = (key, v) => {
  const out = fmt(v);
  if (out === "" || out == null) return "-";
  return key === "percent" && !String(out).includes("%") ? `${out}%` : out;
};

// ─── Download helpers ────────────────────────────────────────
const fileNameFromUrl = (url) => {
  try {
    const last = new URL(url).pathname.split("/").pop() || "";
    return decodeURIComponent(last) || "result.csv";
  } catch {
    return "result.csv";
  }
};

const triggerDownload = (href, name, { newTab = false } = {}) => {
  const link = document.createElement("a");
  link.href = href;
  link.download = name;
  if (newTab) {
    link.target = "_blank";
    link.rel = "noopener";
  }
  document.body.appendChild(link);
  link.click();
  link.remove();
};

const saveBlob = (blob, name) => {
  const objUrl = window.URL.createObjectURL(blob);
  triggerDownload(objUrl, name);
  window.URL.revokeObjectURL(objUrl);
};

// ─── Styles (Tailwind) ───────────────────────────────────────
const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";
const ui = {
  page: "text-slate-900 font-['outfit'] pb-4",
  wrap: "w-full min-w-0",
  card: "bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 text-slate-900 min-w-0 max-w-full box-border shadow-[0_8px_30px_-12px_rgba(16,71,213,0.15)]",
  scroll: "overflow-x-auto max-sm:overflow-visible rounded-xl",
  table: "w-full border-separate border-spacing-0 text-sm whitespace-nowrap max-sm:block max-sm:whitespace-normal",
  thead: "max-sm:hidden",
  tbody: "max-sm:block",
  th: "bg-[#F1F4FC] text-slate-600 text-[13px] font-semibold tracking-wide text-left px-4 py-3 first:rounded-l-xl last:rounded-r-xl",
  tr: "group transition-colors hover:bg-[#f4f7ff] max-sm:block max-sm:w-full max-sm:bg-white max-sm:border max-sm:border-slate-200 max-sm:rounded-2xl max-sm:px-4 max-sm:py-1.5 max-sm:mb-3 max-sm:shadow-sm",
  td: "px-4 py-3.5 max-sm:flex max-sm:w-full max-sm:justify-between max-sm:items-center max-sm:gap-4 max-sm:px-0 max-sm:py-2.5 max-sm:text-right max-sm:text-[13px] max-sm:before:content-[attr(data-label)] max-sm:before:flex-none max-sm:before:text-slate-500 max-sm:before:text-xs max-sm:before:font-medium max-sm:before:text-left",
  tdAction:
    "px-4 py-3.5 bg-white sticky right-0 transition-colors group-hover:bg-[#f4f7ff] max-sm:static max-sm:flex max-sm:w-full max-sm:px-0 max-sm:pt-3 max-sm:pb-2.5 max-sm:bg-transparent",
  thSticky: "sticky right-0",
  view: `inline-flex items-center justify-center gap-1.5 rounded-lg bg-linear-to-r from-[#1047D5] to-[#3969FE] px-4 py-2 text-xs font-semibold tracking-wide text-white shadow-sm shadow-blue-600/20 transition hover:brightness-110 cursor-pointer max-sm:w-full max-sm:py-2.5 ${focusRing}`,

  overlay:
    "fixed inset-0 z-[1050] bg-slate-900/55 backdrop-blur-[2px] grid place-items-center p-4 max-sm:items-end max-sm:p-0",
  modal:
    "bg-white text-slate-900 flex flex-col w-[min(960px,100%)] h-[min(740px,calc(100vh_-_32px))] rounded-2xl shadow-2xl overflow-hidden max-md:w-[min(640px,100%)] max-sm:w-full max-sm:h-[92dvh] max-sm:rounded-[20px_20px_0_0]",
  modalHead: "flex-none flex items-center gap-3 px-5 py-4 bg-linear-to-r from-[#EEF3FF] via-white to-[#E6EEFF] ring-1 ring-inset ring-blue-100 max-sm:px-4 max-sm:py-3",
  close: `ml-auto grid size-9 place-items-center rounded-lg bg-white text-slate-600 ring-1 ring-slate-200 transition hover:bg-slate-100 cursor-pointer ${focusRing}`,
  modalBody:
    "flex-1 min-h-0 overflow-hidden grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] grid-rows-[minmax(0,1fr)] gap-4 px-5 pt-4 pb-5 max-md:grid-cols-[minmax(0,1fr)] max-md:grid-rows-none max-md:auto-rows-max max-md:overflow-y-auto max-sm:p-3 max-sm:gap-3",

  sheet:
    "relative min-h-0 flex items-center justify-center overflow-hidden border border-slate-200 rounded-2xl bg-slate-100 p-3 max-md:h-[60vh] max-sm:h-[52vh] max-sm:p-2",
  sheetImg: "block max-w-full max-h-full w-auto h-auto object-contain rounded-lg shadow-md",
  expand:
    "absolute top-3 right-3 inline-flex h-8 items-center gap-1.5 rounded-lg bg-white/95 px-3 text-xs font-semibold text-blue-600 shadow-sm ring-1 ring-slate-200 transition hover:bg-blue-50 cursor-pointer",
  sheetFail: "text-center text-[12.5px] text-slate-500 px-3 py-8",
  url: "mt-2.5 mb-0 text-[11px] text-slate-500 break-all",

  side: "min-h-0 min-w-0 flex flex-col gap-3 overflow-y-auto pr-1.5 [&>*]:flex-none [scrollbar-width:thin] [scrollbar-color:#c5ccda_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:bg-[#c5ccda] [&::-webkit-scrollbar-thumb]:rounded-md max-md:overflow-visible max-md:pr-0",
  panel: "border border-slate-200 rounded-2xl p-4 bg-white",
  panelHead: "flex items-center gap-2.5 mb-3.5",
  panelH4: "text-sm font-semibold m-0 tracking-wide",
  statTitle: "text-xs font-semibold text-slate-500 mt-0 mb-2",
  stats: "grid grid-cols-3 gap-2 mb-4 max-[360px]:grid-cols-2",
  stat: "rounded-xl px-3 py-2.5 min-w-0",
  statLabel: "block text-[11px] font-medium opacity-70",
  statValue: "block mt-0.5 text-base font-bold break-words tabular-nums",

  subWrap: "overflow-x-auto rounded-xl border border-slate-100",
  subTable: "w-full min-w-[300px] border-collapse text-xs",
  subTh: "bg-slate-50 font-semibold text-left px-3 py-2.5 text-slate-600",
  subTd: "px-3 py-2.5 text-slate-700",

  details: "bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3.5",
  detailsH4: "text-[13px] font-semibold mt-0 mb-2 tracking-wide",
  detailRow:
    "grid grid-cols-[96px_minmax(0,1fr)] gap-1.5 text-[12px] py-1.5 border-b border-slate-200/70 last:border-0 max-sm:grid-cols-[84px_minmax(0,1fr)]",
  dt: "text-slate-500 font-normal",

  lightbox: "fixed inset-0 z-[1100] bg-slate-950/95 flex flex-col",
  lightboxBar: "flex-none flex justify-between items-center gap-3 px-4 py-2.5 text-white text-sm",
  lightboxBtn:
    "h-9 min-w-9 px-3 border border-white/35 rounded-lg bg-transparent text-white text-[13px] cursor-pointer hover:bg-white/15",
};

const ResultList = ({ tableHeaders, tableData, resultBlob, resultUrl }) => {
  const navigate = useNavigate();

  const headers = useMemo(() => tableHeaders || [], [tableHeaders]);
  const rows = useMemo(() => tableData || [], [tableData]);

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [activeIndex, setActiveIndex] = useState(null);
  const [imgFailed, setImgFailed] = useState(false);
  const [fullView, setFullView] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const cols = useMemo(() => {
    const imageCol = findImageColumn(headers, rows);
    const listHeaders = headers.filter((h) => h !== imageCol && !isQuestionCol(h));
    const rollCol = listHeaders.find((h) => /roll/i.test(h)) || listHeaders[0];
    const idCol = headers.find((h) => /^id$/i.test(h.trim()));

    const stats = {};
    const used = new Set([rollCol]);
    Object.entries(STAT_TESTS).forEach(([key, re]) => {
      const h = listHeaders.find((x) => !used.has(x) && re.test(x.trim()));
      if (h) {
        stats[key] = h;
        used.add(h);
      }
    });

    const subjects = {};
    listHeaders.forEach((h) => {
      if (used.has(h)) return;
      const s = parseSubjectColumn(h.trim());
      if (!s) return;
      subjects[s.name] = subjects[s.name] || {};
      subjects[s.name][s.kind] = h;
      used.add(h);
    });

    const questionCols = headers
      .filter(isQuestionCol)
      .sort((a, b) => parseInt(a.trim().slice(1), 10) - parseInt(b.trim().slice(1), 10));
    const subjectCols = new Set(Object.values(subjects).flatMap((o) => Object.values(o)));
    const tableCols = [
      rollCol,
      ...listHeaders.filter((h) => h !== rollCol && !subjectCols.has(h) && !isIdCol(h)),
      ...questionCols,
    ];
    const detailCols = listHeaders.filter((h) => !used.has(h) && !isIdCol(h));
    return { imageCol, rollCol, idCol, stats, subjects, tableCols, detailCols };
  }, [headers, rows]);

  // Rows paired with their original index (so View still opens the right record while searching)
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const all = rows.map((row, idx) => ({ row, idx }));
    if (!q) return all;
    return all.filter(({ row }) =>
      cols.tableCols.some((h) => String(row[h] ?? "").toLowerCase().includes(q))
    );
  }, [rows, search, cols]);

  // Header summary (only when the result has a total-marks column)
  const summary = useMemo(() => {
    const h = cols.stats.total;
    if (!h) return null;
    const nums = rows.map((r) => parseFloat(r[h])).filter((n) => Number.isFinite(n));
    if (!nums.length) return null;
    const avg = nums.reduce((a, b) => a + b, 0) / nums.length;
    return { highest: Math.max(...nums), average: Math.round(avg * 100) / 100 };
  }, [rows, cols]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const start = (currentPage - 1) * PAGE_SIZE;
  const pageRows = filtered.slice(start, start + PAGE_SIZE);
  const active = activeIndex !== null ? rows[activeIndex] : null;

  const closeFull = useCallback(() => {
    setFullView(false);
    setZoomed(false);
  }, []);

  useEffect(() => {
    if (!active) return undefined;
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      if (fullView) closeFull();
      else setActiveIndex(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [active, fullView, closeFull]);

  const openRow = (index) => {
    setImgFailed(false);
    closeFull();
    setActiveIndex(index);
  };

  const handleDownload = async () => {
    if (resultUrl) {
      const name = fileNameFromUrl(resultUrl);
      setDownloading(true);
      try {
        const res = await fetch(resultUrl);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        saveBlob(await res.blob(), name);
      } catch (err) {
        console.error("Download via fetch failed, using direct link:", err);
        triggerDownload(resultUrl, name, { newTab: true });
      } finally {
        setDownloading(false);
      }
      return;
    }
    if (resultBlob instanceof Blob) saveBlob(resultBlob, "result.csv");
  };

  if (!rows.length) {
    return (
      <div className={ui.page}>
        <div className={ui.wrap}>
          <div className={`${ui.card} flex flex-col items-center gap-3 !py-14 text-center`}>
            <span className="grid h-12 w-12 place-items-center rounded-full bg-slate-100 text-slate-400">
              <FiInbox size={22} />
            </span>
            <div>
              <p className="m-0 text-base font-semibold text-slate-800">No result to show</p>
              <p className="m-0 mt-1 text-sm text-slate-500">The result is cleared when the page is refreshed. Generate it again.</p>
            </div>
            <button
              type="button"
              onClick={() => navigate(BACK_PATH)}
              className={`inline-flex items-center gap-2 rounded-xl bg-linear-to-r from-[#1047D5] to-[#3969FE] px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-600/25 transition hover:brightness-110 cursor-pointer ${focusRing}`}
            >
              <FiArrowLeft size={16} /> Back to result generation
            </button>
          </div>
        </div>
      </div>
    );
  }

  const imageUrl = active && cols.imageCol && active[cols.imageCol] ? buildImageUrl(active[cols.imageCol]) : "";
  const statCells = STAT_CARDS.filter(([key]) => cols.stats[key]);
  const subjectRows = Object.entries(cols.subjects);
  const rollLabel = /roll/i.test(cols.rollCol) ? "Roll Number" : cols.rollCol;
  const canDownload = !!resultUrl || resultBlob instanceof Blob;

  const tiles = [
    { label: "Students", value: rows.length, icon: FiUsers, tone: "from-[#1047D5] to-[#3969FE]", soft: "bg-blue-50 text-blue-600" },
    ...(summary
      ? [
          { label: "Highest score", value: summary.highest, icon: FiAward, tone: "from-emerald-500 to-teal-500", soft: "bg-emerald-50 text-emerald-600" },
          { label: "Average score", value: summary.average, icon: FiTrendingUp, tone: "from-indigo-500 to-blue-500", soft: "bg-indigo-50 text-indigo-600" },
        ]
      : []),
  ];

  return (
    <div className={ui.page}>
      <div className={ui.wrap}>
        <div className={ui.card}>
          {/* Header band */}
          <div className="relative mb-5 overflow-hidden rounded-2xl bg-linear-to-r from-[#EEF3FF] via-white to-[#E6EEFF] p-4 ring-1 ring-inset ring-blue-100 sm:p-5">
            <span aria-hidden className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-blue-400/15 blur-2xl" />
            <span aria-hidden className="pointer-events-none absolute -bottom-20 left-1/3 h-40 w-40 rounded-full bg-indigo-400/10 blur-2xl" />

            <div className="relative flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h3 className="m-0 text-xl font-semibold tracking-wide text-slate-900 sm:text-2xl">Result List</h3>
                <p className="m-0 mt-1 text-sm text-slate-500">Open a student to see the sheet, marks and subject-wise scores.</p>
              </div>

              <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center lg:w-auto">
                <div className="relative w-full sm:w-64">
                  <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <input
                    type="text"
                    aria-label="Search results"
                    className="h-11 w-full rounded-xl border border-white bg-white/90 pl-10 pr-4 text-sm text-slate-700 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                    placeholder="Search roll number or name"
                    value={search}
                    onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => navigate(BACK_PATH, { replace: true })}
                    className={`inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-slate-700 shadow-sm ring-1 ring-slate-200 transition hover:bg-slate-50 cursor-pointer sm:flex-none ${focusRing}`}
                  >
                    <FiArrowLeft size={16} /> Back
                  </button>
                  {canDownload && (
                    <button
                      type="button"
                      onClick={handleDownload}
                      disabled={downloading}
                      className={`inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white shadow-lg shadow-emerald-600/25 transition hover:bg-emerald-700 cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 sm:flex-none ${focusRing}`}
                    >
                      <FiDownload size={16} /> {downloading ? "Downloading…" : "Download"}
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className={`relative mt-5 grid grid-cols-2 gap-3 ${tiles.length === 3 ? "lg:grid-cols-3" : "lg:grid-cols-1"}`}>
              {tiles.map(({ label, value, icon: Icon, tone, soft }, i) => (
                <div
                  key={label}
                  className={`relative overflow-hidden rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-100 transition hover:-translate-y-0.5 hover:shadow-md ${
                    tiles.length === 3 && i === 0 ? "max-sm:col-span-2" : ""
                  }`}
                >
                  <span aria-hidden className={`absolute inset-x-0 top-0 h-1 bg-linear-to-r ${tone}`} />
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="m-0 text-2xl font-semibold leading-none text-slate-900 tabular-nums">{value}</p>
                      <p className="m-0 mt-2 text-xs font-medium text-slate-500">{label}</p>
                    </div>
                    <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${soft}`}>
                      <Icon size={18} />
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Table (cards on phones) */}
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-slate-200 px-4 py-14 text-center">
              <span className="grid h-12 w-12 place-items-center rounded-full bg-slate-100 text-slate-400">
                <FiInbox size={22} />
              </span>
              <div>
                <p className="m-0 text-sm font-semibold text-slate-700">No matching students</p>
                <p className="m-0 mt-1 text-sm text-slate-400">Try a different roll number or name.</p>
              </div>
              <button
                type="button"
                onClick={() => setSearch("")}
                className="rounded-lg border border-blue-600 px-4 py-2 text-xs font-semibold text-blue-600 transition hover:bg-blue-50 cursor-pointer"
              >
                Clear search
              </button>
            </div>
          ) : (
            <div className={ui.scroll}>
              <table className={ui.table}>
                <thead className={ui.thead}>
                  <tr>
                    <th className={ui.th}>#</th>
                    {cols.tableCols.map((h) => (
                      <th key={h} className={ui.th}>{labelFor(h)}</th>
                    ))}
                    <th className={`${ui.th} ${ui.thSticky}`}>Action</th>
                  </tr>
                </thead>
                <tbody className={ui.tbody}>
                  {pageRows.map(({ row, idx }, i) => {
                    const line = i === pageRows.length - 1 ? "" : "border-b border-slate-100 max-sm:border-dashed max-sm:border-slate-200";
                    return (
                      <tr key={idx} className={ui.tr}>
                        <td data-label="#" className={`${ui.td} ${line} text-slate-400 font-medium`}>
                          {start + i + 1}
                        </td>
                        {cols.tableCols.map((h, c) => (
                          <td
                            key={h}
                            data-label={labelFor(h)}
                            className={`${ui.td} ${line} ${c === 0 ? "text-slate-900 font-semibold" : "text-slate-600"}`}
                          >
                            {fmt(row[h])}
                          </td>
                        ))}
                        <td data-label="Action" className={`${ui.tdAction} ${line}`}>
                          <button type="button" className={ui.view} onClick={() => openRow(idx)}>
                            <FiEye size={14} /> View
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Footer */}
          <div className="mt-5 flex flex-col items-center justify-between gap-3 sm:flex-row">
            <span className="text-xs text-slate-500">
              {filtered.length === 0
                ? "Showing 0 of 0 students"
                : `Showing ${start + 1}-${start + pageRows.length} of ${filtered.length} students`}
            </span>
            <div className="min-w-0 max-w-full max-sm:flex max-sm:justify-center max-sm:overflow-x-auto max-sm:[&_ul]:flex-wrap max-sm:[&_ul]:justify-center">
              <Pagination currentPage={currentPage} totalPages={pageCount} onPageChange={setPage} className="my-0" />
            </div>
          </div>
        </div>
      </div>

      {/* Report card modal */}
      {active && (
        <div className={ui.overlay} onClick={() => setActiveIndex(null)}>
          <div className={ui.modal} role="dialog" aria-modal="true" aria-label="Report card" onClick={(e) => e.stopPropagation()}>
            <div className={ui.modalHead}>
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-linear-to-br from-[#1047D5] to-[#3969FE] text-white shadow-md shadow-blue-600/25">
                <FiFileText size={20} />
              </span>
              <div className="min-w-0">
                <h3 className="m-0 text-xl font-semibold tracking-wide text-slate-900 max-[360px]:text-lg">Report Card</h3>
                <p className="m-0 mt-0.5 truncate text-xs text-slate-500">{rollLabel} : {active[cols.rollCol]}</p>
              </div>
              <button type="button" className={ui.close} aria-label="Close" onClick={() => setActiveIndex(null)}>
                <FiX size={18} />
              </button>
            </div>

            <div className={ui.modalBody}>
              <div className={ui.sheet}>
                {imageUrl && !imgFailed ? (
                  <>
                    <img className={ui.sheetImg} src={imageUrl} alt="Scanned OMR sheet" onError={() => setImgFailed(true)} />
                    <button type="button" className={ui.expand} onClick={() => setFullView(true)}>
                      <FiMaximize2 size={13} /> Full screen
                    </button>
                  </>
                ) : (
                  <div className={ui.sheetFail}>
                    <p>
                      {cols.imageCol
                        ? "The scanned sheet could not be loaded."
                        : "No image in this result. Select FileName under Extra columns."}
                    </p>
                    {imageUrl && (
                      <>
                        <a className="text-blue-600" href={imageUrl} target="_blank" rel="noreferrer">Open it directly</a>
                        <p className={ui.url}>{imageUrl}</p>
                      </>
                    )}
                  </div>
                )}
              </div>

              <div className={ui.side}>
                {(statCells.length > 0 || subjectRows.length > 0) && (
                  <section className={ui.panel}>
                    <div className={ui.panelHead}>
                      <span className="grid size-8 place-items-center rounded-lg bg-blue-50 text-blue-600"><FiBarChart2 size={16} /></span>
                      <h4 className={ui.panelH4}>Exam Results Summary</h4>
                    </div>

                    {statCells.length > 0 && (
                      <>
                        <p className={ui.statTitle}>Overall statistics</p>
                        <div className={ui.stats}>
                          {statCells.map(([key, label]) => (
                            <div key={key} className={`${ui.stat} ${STAT_TONES[key]}`}>
                              <span className={ui.statLabel}>{label}</span>
                              <b className={ui.statValue}>{statValue(key, active[cols.stats[key]])}</b>
                            </div>
                          ))}
                        </div>
                      </>
                    )}
      
                    {subjectRows.length > 0 && (
                      <div className={ui.subWrap}>
                        <table className={ui.subTable}>
                          <thead>
                            <tr>
                              <th className={ui.subTh}>Subject</th>
                              <th className={ui.subTh}>Correct</th>
                              <th className={ui.subTh}>Wrong</th>
                              <th className={ui.subTh}>Marks</th>
                            </tr>
                          </thead>
                          <tbody>
                            {subjectRows.map(([name, c], r) => {
                              const td = `${ui.subTd} ${r === subjectRows.length - 1 ? "" : "border-b border-slate-100"}`;
                              return (
                                <tr key={name}>
                                  <td className={`${td} font-semibold text-slate-900`}>{name}</td>
                                  <td className={`${td} text-emerald-700`}>{c.correct ? fmt(active[c.correct]) : "-"}</td>
                                  <td className={`${td} text-rose-600`}>{c.wrong ? fmt(active[c.wrong]) : "-"}</td>
                                  <td className={`${td} font-semibold`}>{c.marks ? fmt(active[c.marks]) : "-"}</td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </section>
                )}

                <section className={ui.details}>
                  <h4 className={ui.detailsH4}>Details</h4>
                  <dl className="m-0">
                    <div className={ui.detailRow}><dt className={ui.dt}>ID</dt><dd className="m-0 text-slate-900 break-words">: {cols.idCol ? active[cols.idCol] : activeIndex + 1}</dd></div>
                    {cols.detailCols.map((h) => {
                      let v = fmt(active[h]);
                      const isStatus = /status/i.test(h);
                      if (isStatus && /^true$/i.test(String(v))) v = "Checked";
                      const good = isStatus && /check|success|done|pass|complete|true/i.test(String(v));
                      return (
                        <div key={h} className={ui.detailRow}>
                          <dt className={ui.dt}>{labelFor(h)}</dt>
                          <dd className={`m-0 break-words ${good ? "text-emerald-600 font-medium" : "text-slate-900"}`}>: {v === "" ? "-" : v}</dd>
                        </div>
                      );
                    })}
                  </dl>
                </section>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Full-screen image */}
      {active && fullView && imageUrl && (
        <div className={ui.lightbox} role="dialog" aria-modal="true" aria-label="Scanned sheet, full screen">
          <div className={ui.lightboxBar}>
            <span>{rollLabel} : {active[cols.rollCol]}</span>
            <div className="flex gap-2">
              <button type="button" className={ui.lightboxBtn} onClick={() => setZoomed((z) => !z)}>
                {zoomed ? "Fit to screen" : "Actual size"}
              </button>
              <button type="button" className={ui.lightboxBtn} aria-label="Close full screen" onClick={closeFull}>
                <FiX size={16} />
              </button>
            </div>
          </div>
          <div
            className={`flex-1 min-h-0 grid px-4 pb-4 ${
              zoomed ? "overflow-auto items-start justify-items-center" : "overflow-hidden place-items-center"
            }`}
          >
            <img
              className={`rounded ${zoomed ? "max-w-none max-h-none cursor-zoom-out" : "max-w-full max-h-full object-contain cursor-zoom-in"}`}
              src={imageUrl}
              alt="Scanned OMR sheet"
              onClick={() => setZoomed((z) => !z)}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default ResultList;