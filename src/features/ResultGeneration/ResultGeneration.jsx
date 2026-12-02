import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import { fetchCsvHeader, generateResultExcel2, getDBRecords, } from "../../services/api/RGService";

// ─── Constants ───────────────────────────────────────────────
const ALLOWED_EXT = [".csv", ".xlsx", ".xls"];
const MAX_FILE_MB = 10;
const MARK_REGEX = /^\d+(\.\d+)?$/;
const SUBJECT_COLORS = [
  "#2457e6",
  "#0e9f8e",
  "#e08a1e",
  "#b04ad6",
  "#d6456b",
  "#5b7083",
];

// ─── Styles (Tailwind) ───────────────────────────────────────
const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";
const ring = "focus:outline-none focus:border-blue-500 focus:bg-white focus:ring-[3px] focus:ring-blue-100";
const fieldBase = "w-full h-11 border rounded-xl px-3.5 text-sm text-slate-900 bg-slate-50 transition-[border-color,box-shadow,background-color]";
const fieldBorder = (err) => (err ? "border-red-500 bg-red-50/40" : "border-slate-200");
const inputCls = (err) =>
  `${fieldBase} ${fieldBorder(err)} ${err ? "" : "hover:border-slate-300"} ${ring}`;

const btnBase = `inline-flex items-center justify-center gap-2 px-5 rounded-xl font-semibold cursor-pointer border transition disabled:opacity-55 disabled:cursor-not-allowed ${focusRing}`;
const btn = {
  primaryBlock: `${btnBase} w-full h-12 text-[15px] border-transparent bg-linear-to-r from-[#1047D5] to-[#3969FE] text-white shadow-lg shadow-blue-600/25 enabled:hover:brightness-110 enabled:hover:-translate-y-0.5`,
  outline: `${btnBase} h-10 text-sm bg-white border-blue-600 text-blue-600 enabled:hover:bg-blue-50`,
};
const iconBtn = `flex-none border-0 bg-transparent text-slate-500 size-8 rounded-lg grid place-items-center cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600`;

// Layout note: the form + summary sit side by side only from 1280px up.
// The app sidebar eats ~260px, so at 1024px a two-column layout leaves the
// form far too narrow. Below 1280px the summary stacks under the form.
const ui = {
  page: "text-slate-900 font-['outfit'] pb-4",
  wrap: "w-full rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-[0_8px_30px_-12px_rgba(16,71,213,0.15)]",
  grid: "grid grid-cols-[minmax(0,1fr)] gap-5 items-start min-[1280px]:grid-cols-[minmax(0,1fr)_320px]",
  main: "flex flex-col gap-4 min-w-0",
  side: "min-w-0 min-[1280px]:sticky min-[1280px]:top-4",
  card: "bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-sm",

  stepHead: "flex items-start gap-3 mb-5",
  badge: "flex-none size-8 rounded-xl grid place-items-center text-sm font-bold transition-colors shadow-sm",
  stepTitle: "text-base font-semibold m-0 pt-1 leading-6 tracking-wide",
  stepHint: "text-[13px] text-slate-500 mt-0.5 mb-0",
  optional: "ml-auto flex-none text-xs font-medium text-slate-500 bg-slate-100 rounded-full px-2.5 py-0.5 leading-5",

  field: "min-w-0",
  label: "block text-[13px] font-semibold mb-1.5 text-slate-700",
  req: "text-red-500 ml-0.5",
  error: "text-red-600 text-[12.5px] mt-1.5 mb-0",
  note: "text-slate-500 text-[12.5px] mt-1.5 mb-0",
  linkBtn: "border-0 bg-transparent p-0 text-blue-600 font-semibold [font-size:inherit] cursor-pointer underline",
  row2: "grid grid-cols-2 gap-3.5 max-md:grid-cols-1",
  // items-end keeps the three inputs on one line even if a label wraps
  row3: "grid grid-cols-3 gap-3.5 items-end max-md:grid-cols-1",
  stack: "flex flex-col gap-4",

  dropBase:
    "flex items-center gap-3.5 border-2 border-dashed rounded-2xl py-5 px-4 sm:px-5 cursor-pointer transition-colors focus-within:ring-[3px] focus-within:ring-blue-600/20",
  dropIcon: "flex-none size-11 rounded-xl grid place-items-center bg-linear-to-br from-[#1047D5] to-[#3969FE] text-white shadow-md shadow-blue-600/25",
  dropTitle: "text-sm font-semibold m-0",
  dropSub: "text-[12.5px] text-slate-500 mt-0.5 mb-0",
  file: "flex items-center gap-3 border border-emerald-200 bg-emerald-50 rounded-2xl px-4 py-3.5",
  fileIcon: "flex-none size-10 rounded-xl grid place-items-center bg-white text-emerald-600 shadow-sm",
  fileBody: "min-w-0 flex-1",
  fileName: "text-sm font-semibold m-0 overflow-hidden text-ellipsis whitespace-nowrap",
  fileMeta: "text-[12.5px] text-slate-500 mt-px mb-0",

  switches: "flex flex-wrap gap-x-6 gap-y-3 mt-5",
  switchLabel: "relative inline-flex items-center gap-2.5 text-sm cursor-pointer select-none",
  switchInput: "peer absolute inset-0 size-full m-0 opacity-0 cursor-pointer",
  switchTrack:
    "relative flex-none w-10 h-[22px] rounded-full bg-slate-300 transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:size-[18px] after:rounded-full after:bg-white after:shadow-[0_1px_2px_rgba(0,0,0,0.25)] after:transition-transform peer-checked:bg-blue-600 peer-checked:after:translate-x-[18px] peer-focus-visible:ring-[3px] peer-focus-visible:ring-blue-600/30 motion-reduce:transition-none motion-reduce:after:transition-none",
  divider: "border-0 border-t border-slate-100 my-6",
  subhead: "text-sm font-semibold mt-0 mb-3 tracking-wide",
  spin: "size-4 rounded-full border-2 border-white/45 border-t-white animate-spin motion-reduce:animate-[spin_2s_linear_infinite]",

  mapBox: "border border-slate-200 bg-slate-50/70 rounded-2xl px-4 pt-3.5 pb-3.5 mt-4",
  mapTop: "flex justify-between items-baseline gap-2 mb-2.5 text-[13px]",
  map: "flex flex-wrap gap-1 max-h-32 overflow-y-auto",
  cell: "size-4 rounded transition-colors motion-reduce:transition-none",
  addRow: "flex justify-end mt-4 max-sm:[&>button]:w-full",
  subjects: "list-none mt-4 mb-0 p-0 flex flex-col gap-2",
  subject: "flex items-center gap-2.5 border border-slate-200 rounded-xl py-2.5 pr-2 pl-3.5 bg-white transition hover:border-blue-200 hover:shadow-sm",
  subjectName: "text-sm font-semibold overflow-hidden text-ellipsis whitespace-nowrap min-w-0",
  subjectRange: "ml-auto text-[13px] text-slate-500 whitespace-nowrap tabular-nums",

  colsBar: "flex flex-wrap items-center justify-between gap-2.5 mb-3 text-[13px] text-slate-500",
  chips: "flex flex-wrap gap-2 max-h-[210px] overflow-y-auto p-0.5",
  chipInput: "peer absolute opacity-0 inset-0 size-full m-0 cursor-pointer",
  chipText:
    "inline-flex items-center gap-1.5 h-9 px-4 border border-slate-200 rounded-full text-[13px] bg-white transition-colors group-hover:border-slate-300 peer-checked:bg-blue-50 peer-checked:border-blue-500 peer-checked:text-blue-700 peer-checked:font-semibold peer-focus-visible:ring-[3px] peer-focus-visible:ring-blue-600/30",
  empty: "text-[13.5px] text-slate-500 bg-slate-50 border border-dashed border-slate-200 rounded-xl px-4 py-5 m-0 text-center",

  checks: "list-none mt-0 mb-5 p-0 flex flex-col gap-3",
  checkMark: "flex-none size-5 mt-px rounded-full border-[1.5px] grid place-items-center text-white transition-colors",
  checkVal: "block text-[12.5px] text-slate-500 overflow-hidden text-ellipsis whitespace-nowrap",
  facts: "grid grid-cols-3 gap-2 mb-5",
  alert: "mt-0 mb-4 px-3 py-2.5 rounded-xl text-[13px] bg-amber-50 border border-amber-200 text-amber-900",
};

// ─── Pure helpers (kept outside the component) ──────────────────────────────
const getNum = (q) => Number(String(q).replace(/\D/g, ""));
const cleanHeader = (v) => String(v).replace(/[\u200B-\u200D\uFEFF]/g, "").trim();
const isQuestionCol = (h) => /^q\d+$/i.test(h.trim());
const getExt = (name = "") => name.slice(name.lastIndexOf(".")).toLowerCase();
const formatSize = (bytes) =>
  bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

const normalizeTables = (res) => {
  const list = Array.isArray(res)
    ? res
    : res?.queryResult || res?.data || res?.tables || res?.result || [];
  return list
    .map((t) => {
      if (typeof t === "string") return { value: t, label: t };
      const value = t?.fileName || t?.name || t?.tableName || t?.TABLE_NAME;
      if (!value) return null;
      const label = t?.folderName ? `${t.folderName}` : value;
      return { value, label };
    })
    .filter(Boolean);
};

const extractColumns = (res) => {
  const rows = Array.isArray(res)
    ? res
    : res?.queryResult || res?.data || res?.records || res?.result || [];
  const cols = new Set();
  rows.slice(0, 20).forEach((r) => {
    if (r && typeof r === "object") Object.keys(r).forEach((k) => cols.add(k));
  });
  return [...cols];
};

const parseCsv = (text) => {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') {
        inQuotes = false;
      } else {
        field += c;
      }
    } else if (c === '"') {
      inQuotes = true;
    } else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += c;
    }
  }
  if (field !== "" || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((cell) => cell !== ""));
};

const rowsToCsvBlob = (headers, rows) => {
  const esc = (v) => {
    const s = v == null ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [
    headers.map(esc).join(","),
    ...rows.map((r) => headers.map((h) => esc(r[h])).join(",")),
  ];
  return new Blob([lines.join("\n")], { type: "text/csv" });
};

// Turns the API response into { headers, tableData, blob, url }.
// `url` is the CSV link the backend sends ("" when the backend sent none).
const toResult = async (data) => {
  const jsonRows = Array.isArray(data) ? data : data?.data || data?.rows;
  if (Array.isArray(jsonRows) && !(data instanceof Blob)) {
    const headers = jsonRows.length ? Object.keys(jsonRows[0]) : [];
    return {
      headers,
      tableData: jsonRows,
      blob: rowsToCsvBlob(headers, jsonRows), // fallback if there is no url
      url: Array.isArray(data) ? "" : data?.url || "",
    };
  }

  const buffer =
    data instanceof Blob
      ? await data.arrayBuffer()
      : data instanceof ArrayBuffer
        ? data
        : null;

  if (buffer) {
    const b = new Uint8Array(buffer, 0, 2);
    if (b[0] === 0x50 && b[1] === 0x4b) {
      throw new Error(
        "The server returned an Excel file. Ask the backend for CSV output.",
      );
    }
  }

  const text = buffer ? new TextDecoder().decode(buffer) : String(data ?? "");
  const [head = [], ...body] = parseCsv(text);
  const headers = head.map((h) => h.trim());
  const tableData = body.map((r) => {
    const obj = {};
    headers.forEach((h, i) => (obj[h] = r[i] ?? ""));
    return obj;
  });
  return { headers, tableData, blob: new Blob([text], { type: "text/csv" }), url: "" };
};

const buildQuestionsParam = (list) =>
  JSON.stringify(
    list.map((q) => ({ subject: q.subject, startQ: q.startQ, endQ: q.endQ })),
  );

const Icon = ({ name, size = 18 }) => {
  const paths = {
    upload: "M12 16V4m0 0l-4 4m4-4l4 4M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3",
    file: "M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8l-5-5zm0 0v5h5",
    close: "M6 6l12 12M18 6L6 18",
    trash: "M4 7h16M10 11v6m4-6v6M6 7l1 12a1 1 0 001 1h8a1 1 0 001-1l1-12M9 7V4h6v3",
    check: "M5 12.5l4.5 4.5L19 7.5",
    plus: "M12 5v14M5 12h14",
    chevron: "M6 9l6 6 6-6",
    search: "M11 4a7 7 0 100 14 7 7 0 000-14zm9 16l-4.2-4.2",
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
};

const FieldError = ({ message }) =>
  message ? (
    <p className={ui.error} role="alert">
      {message}
    </p>
  ) : null;

const StepHead = ({ n, done, title, hint, optional }) => (
  <div className={ui.stepHead}>
    <span
      className={`${ui.badge} ${
        done ? "bg-emerald-600 text-white" : "bg-linear-to-br from-[#1047D5] to-[#3969FE] text-white shadow-blue-600/25"
      }`}
    >
      {done ? <Icon name="check" size={16} /> : n}
    </span>
    <div className="min-w-0">
      <h2 className={ui.stepTitle}>{title}</h2>
      {hint && <p className={ui.stepHint}>{hint}</p>}
    </div>
    {optional && <span className={`${ui.optional} mt-1`}>Optional</span>}
  </div>
);

// Wraps the part of `text` that matches the search query.
const Highlight = ({ text, query }) => {
  if (!query) return text;
  const i = text.toLowerCase().indexOf(query);
  if (i < 0) return text;
  return (
    <>
      {text.slice(0, i)}
      <mark className="rounded-sm bg-amber-100 text-inherit">{text.slice(i, i + query.length)}</mark>
      {text.slice(i + query.length)}
    </>
  );
};

/**
 * Searchable dropdown that replaces the native <select>.
 * options: [{ value, label, hint? }]  (hint = small grey text, e.g. to tell duplicates apart)
 * Keyboard: ArrowUp/Down to move, Enter to pick, Esc to close, type to filter.
 */
const SearchSelect = ({
  id,
  value,
  onChange,
  options,
  placeholder = "Select",
  disabled = false,
  invalid = false,
  searchPlaceholder = "Search…",
  searchThreshold = 7, // the search box only appears for lists longer than this
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [openUp, setOpenUp] = useState(false);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const searchRef = useRef(null);
  const listRef = useRef(null);

  const listId = `${id}-list`;
  const showSearch = options.length > searchThreshold;
  const selected = options.find((o) => o.value === value);
  const q = query.trim().toLowerCase();

  const filtered = useMemo(
    () =>
      q
        ? options.filter(
            (o) =>
              o.label.toLowerCase().includes(q) ||
              String(o.hint || "").toLowerCase().includes(q),
          )
        : options,
    [options, q],
  );

  const openList = () => {
    if (disabled) return;
    const rect = rootRef.current?.getBoundingClientRect();
    if (rect) {
      const below = window.innerHeight - rect.bottom;
      setOpenUp(below < 340 && rect.top > below); // flip up when there is no room below
    }
    const idx = options.findIndex((o) => o.value === value);
    setActive(idx >= 0 ? idx : 0);
    setQuery("");
    setOpen(true);
  };

  const closeList = () => setOpen(false);

  const choose = (opt) => {
    onChange(opt.value);
    setOpen(false);
    triggerRef.current?.focus();
  };

  // focus the search box when the list opens
  useEffect(() => {
    if (open && showSearch) searchRef.current?.focus();
  }, [open, showSearch]);

  // close on outside click
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  // keep the highlighted option visible
  useEffect(() => {
    if (!open) return;
    listRef.current
      ?.querySelector(`[data-idx="${active}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  const onKeyDown = (e) => {
    if (disabled) return;
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        if (!open) openList();
        else setActive((i) => Math.min(i + 1, filtered.length - 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        if (!open) openList();
        else setActive((i) => Math.max(i - 1, 0));
        break;
      case "Enter":
        if (open) {
          e.preventDefault();
          if (filtered[active]) choose(filtered[active]);
        }
        break;
      case "Escape":
        if (open) {
          e.preventDefault();
          closeList();
          triggerRef.current?.focus();
        }
        break;
      case "Tab":
        if (open) closeList();
        break;
      default:
    }
  };

  return (
    <div ref={rootRef} className="relative" onKeyDown={onKeyDown}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => (open ? closeList() : openList())}
        className={`${fieldBase} ${fieldBorder(invalid)} ${invalid ? "" : "enabled:hover:border-slate-300"} ${ring} flex cursor-pointer items-center justify-between gap-2 text-left disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400 ${
          open ? "!border-blue-500 !bg-white ring-[3px] ring-blue-100" : ""
        }`}
      >
        <span className={`min-w-0 truncate ${selected ? "" : "text-slate-400"}`}>
          {selected ? selected.label : placeholder}
        </span>
        <span className={`flex-none text-slate-400 transition-transform duration-200 motion-reduce:transition-none ${open ? "rotate-180" : ""}`}>
          <Icon name="chevron" size={16} />
        </span>
      </button>

      {open && (
        <div
          className={`rg-pop absolute left-0 right-0 z-30 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_16px_40px_-12px_rgba(15,23,42,0.28)] ${
            openUp ? "bottom-full mb-1.5" : "top-full mt-1.5"
          }`}
        >
          {showSearch && (
            <div className="border-b border-slate-100 p-2">
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                  <Icon name="search" size={15} />
                </span>
                <input
                  ref={searchRef}
                  type="text"
                  role="combobox"
                  aria-expanded="true"
                  aria-autocomplete="list"
                  aria-controls={listId}
                  aria-activedescendant={filtered.length ? `${id}-opt-${active}` : undefined}
                  aria-label={searchPlaceholder}
                  placeholder={searchPlaceholder}
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setActive(0);
                  }}
                  className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-8 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-[3px] focus:ring-blue-100"
                />
                {query && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      setQuery("");
                      setActive(0);
                      searchRef.current?.focus();
                    }}
                    className="absolute right-1.5 top-1/2 grid size-6 -translate-y-1/2 cursor-pointer place-items-center rounded-md border-0 bg-transparent text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                  >
                    <Icon name="close" size={13} />
                  </button>
                )}
              </div>
            </div>
          )}

          <ul
            ref={listRef}
            id={listId}
            role="listbox"
            className="m-0 max-h-60 list-none overflow-y-auto p-1.5"
          >
            {filtered.length === 0 ? (
              <li className="px-3 py-6 text-center text-[13px] text-slate-500">
                {options.length === 0 ? "Nothing to select yet." : `No match for "${query.trim()}".`}
              </li>
            ) : (
              filtered.map((o, i) => {
                const isSel = o.value === value;
                const isActive = i === active;
                return (
                  <li
                    key={o.value}
                    id={`${id}-opt-${i}`}
                    data-idx={i}
                    role="option"
                    aria-selected={isSel}
                    onMouseEnter={() => setActive(i)}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => choose(o)}
                    className={`flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm ${
                      isActive ? "bg-blue-50 text-blue-700" : "text-slate-700"
                    } ${isSel ? "font-semibold" : ""}`}
                  >
                    <span className="min-w-0 flex-1 truncate">
                      <Highlight text={o.label} query={q} />
                    </span>
                    {o.hint && (
                      <span className="max-w-[45%] flex-none truncate text-xs font-normal text-slate-400" title={o.hint}>
                        {o.hint}
                      </span>
                    )}
                    {isSel && (
                      <span className="flex-none text-blue-600">
                        <Icon name="check" size={15} />
                      </span>
                    )}
                  </li>
                );
              })
            )}
          </ul>

          {showSearch && (
            <div className="border-t border-slate-100 bg-slate-50/70 px-3 py-1.5 text-xs text-slate-400">
              {q ? `${filtered.length} of ${options.length}` : `${options.length} options`}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// ─── Component ───────────────────────────────────────────────────────────────
const ResultGenerateUI = () => {
  const navigate = useNavigate();

  const [keyFile, setKeyFile] = useState(null);
  const [ansKeyHeaders, setAnsKeyHeaders] = useState([]);
  const [tables, setTables] = useState([]);
  const [tableName, setTableName] = useState("");
  const [selectedKey, setSelectedKey] = useState("");
  const [positive, setPositive] = useState("1");
  const [negative, setNegative] = useState("0");
  const [percentage, setPercentage] = useState(false);
  const [grade, setGrade] = useState(false);

  const [extraHeaders, setExtraHeaders] = useState([]);

  const [subject, setSubject] = useState("");
  const [startQ, setStartQ] = useState("");
  const [endQ, setEndQ] = useState("");
  const [questionList, setQuestionList] = useState([]);

  const [errors, setErrors] = useState({});
  const [tablesLoading, setTablesLoading] = useState(false);
  const [tablesError, setTablesError] = useState("");
  const [keyLoading, setKeyLoading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [tableColumns, setTableColumns] = useState([]);
  const [columnsLoading, setColumnsLoading] = useState(false);
  const [columnsError, setColumnsError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const setError = (field, msg) =>
    setErrors((prev) => ({ ...prev, [field]: msg }));

  const loadTables = async () => {
    setTablesLoading(true);
    setTablesError("");
    try {
      const res = await getDBRecords();
      const list = normalizeTables(res);
      setTables(list);
      if (list.length === 0) setTablesError("No saved scan tables found.");
    } catch (err) {
      console.error("Error loading tables:", err);
      setTablesError("Could not load scan tables.");
    } finally {
      setTablesLoading(false);
    }
  };

  useEffect(() => {
    loadTables();
  }, []);

  const loadTableColumns = async (name) => {
    setTableColumns([]);
    setSelectedKey("");
    setExtraHeaders([]);
    setColumnsError("");
    if (!name) return;

    setColumnsLoading(true);
    try {
      const res = await getDBRecords(name);
      const cols = extractColumns(res);
      setTableColumns(cols);
      if (cols.length === 0) setColumnsError("This table has no columns to select.");
    } catch (err) {
      console.error("Error loading table columns:", err);
      setColumnsError("Could not load the table columns. Select the table again.");
    } finally {
      setColumnsLoading(false);
    }
  };

  const processKeyFile = async (file) => {
    if (!file) return;

    if (!ALLOWED_EXT.includes(getExt(file.name))) {
      setError("keyFile", "Invalid file type. Upload a .csv, .xlsx or .xls file.");
      return;
    }
    if (file.size > MAX_FILE_MB * 1024 * 1024) {
      setError("keyFile", `File is too large. Maximum size is ${MAX_FILE_MB} MB.`);
      return;
    }

    setKeyLoading(true);
    try {
      const headers = ((await fetchCsvHeader(file)) || []).map(cleanHeader);
      if (headers.length === 0) {
        setError("keyFile", "No column headers found in this file.");
        return;
      }
      if (!headers.some((h) => h.toLowerCase().startsWith("q"))) {
        setError(
          "keyFile",
          "No question columns (Q1, Q2, …) found in the answer key.",
        );
        return;
      }
      setKeyFile(file);
      setAnsKeyHeaders(headers);
      setErrors((prev) => ({ ...prev, keyFile: "" }));
      setQuestionList([]);
      setStartQ("");
      setEndQ("");
    } catch (err) {
      console.error("Error reading key file:", err);
      setError("keyFile", "Could not read this file. Check the format and try again.");
    } finally {
      setKeyLoading(false);
    }
  };

  const handleKeyFile = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    processKeyFile(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    if (!keyLoading) processKeyFile(e.dataTransfer.files?.[0]);
  };

  const clearKeyFile = () => {
    setKeyFile(null);
    setAnsKeyHeaders([]);
    setQuestionList([]);
    setStartQ("");
    setEndQ("");
  };

  const questionHeaders = useMemo(
    () =>
      ansKeyHeaders
        .filter((h) => h.toLowerCase().startsWith("q"))
        .sort((a, b) => getNum(a) - getNum(b)),
    [ansKeyHeaders],
  );

  const ownerMap = useMemo(() => {
    const map = new Map();
    questionList.forEach((q, idx) => {
      for (let i = getNum(q.startQ); i <= getNum(q.endQ); i++) map.set(i, idx);
    });
    return map;
  }, [questionList]);

  const previewSet = useMemo(() => {
    const set = new Set();
    if (startQ && endQ)
      for (let i = getNum(startQ); i <= getNum(endQ); i++) set.add(i);
    return set;
  }, [startQ, endQ]);

  const assignedCount = ownerMap.size;

  const handleAddSubject = () => {
    const name = subject.trim();
    let msg = "";

    if (!keyFile) msg = "Upload the answer key first.";
    else if (!name) msg = "Enter a subject name.";
    else if (!startQ || !endQ) msg = "Select the start and end question.";
    else if (
      questionList.some((q) => q.subject.toLowerCase() === name.toLowerCase())
    )
      msg = `Subject "${name}" is already added.`;
    else {
      const s = getNum(startQ);
      const e = getNum(endQ);
      if (s > e) msg = "Start question must not be after the end question.";
      else {
        for (let i = s; i <= e; i++) {
          if (ownerMap.has(i)) {
            msg = `Question ${i} already belongs to another subject.`;
            break;
          }
        }
      }
    }

    if (msg) {
      setError("ranges", msg);
      return;
    }

    setQuestionList((prev) =>
      [...prev, { subject: name, startQ, endQ }].map((item, i) => ({
        ...item,
        id: i + 1,
      })),
    );
    setSubject("");
    setStartQ("");
    setEndQ("");
    setError("ranges", "");
  };

  const handleDeleteSubject = (id) => {
    if (!window.confirm("Remove this subject range?")) return;
    setQuestionList((prev) =>
      prev.filter((q) => q.id !== id).map((q, i) => ({ ...q, id: i + 1 })),
    );
  };

  const toggleHeader = (h) =>
    setExtraHeaders((prev) =>
      prev.includes(h) ? prev.filter((x) => x !== h) : [...prev, h],
    );

  const selectableColumns = tableColumns.filter((h) => !isQuestionCol(h));
  const headerOptions = selectableColumns.filter((h) => h !== selectedKey);

  const allHeadersChecked =
    headerOptions.length > 0 && extraHeaders.length === headerOptions.length;

  const toggleAllHeaders = () =>
    setExtraHeaders(allHeadersChecked ? [] : [...headerOptions]);

  // Options for the dropdowns (table name only, no file-name hint).
  const tableOptions = useMemo(
    () => tables.map((t) => ({ value: t.value, label: t.label })),
    [tables],
  );

  const columnOptions = useMemo(
    () =>
      tableColumns
        .filter((h) => !isQuestionCol(h))
        .map((h) => ({ value: h, label: h })),
    [tableColumns],
  );

  const startOptions = useMemo(
    () =>
      questionHeaders
        .filter((q) => !ownerMap.has(getNum(q)))
        .map((q) => ({ value: q, label: q })),
    [questionHeaders, ownerMap],
  );

  const endOptions = useMemo(
    () =>
      questionHeaders
        .filter(
          (q) =>
            startQ && getNum(q) >= getNum(startQ) && !ownerMap.has(getNum(q)),
        )
        .map((q) => ({ value: q, label: q })),
    [questionHeaders, ownerMap, startQ],
  );

  const validate = () => {
    const e = {};
    if (!keyFile) e.keyFile = "Upload the answer key (.csv, .xlsx or .xls).";
    if (!tableName) e.tableName = "Select a bubble scan table.";
    if (!selectedKey) e.selectedKey = "Select the key that identifies each student.";
    if (!MARK_REGEX.test(String(positive).trim()))
      e.positive = "Enter a valid number, e.g. 1 or 0.25.";
    if (!MARK_REGEX.test(String(negative).trim()))
      e.negative = "Enter a valid number, e.g. 0 or 0.25.";
    if (questionList.length === 0)
      e.ranges =
        subject.trim() && startQ && endQ
          ? `Click "Add subject" to save "${subject.trim()}" (${startQ} to ${endQ}) first.`
          : "Add at least one subject with a question range.";
    setErrors(e);
    return e;
  };

  const handleProcess = async () => {
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      console.warn("Validation failed:", errs);
      toast(`Cannot generate. ${Object.values(errs).join(" ")}`, { icon: "⚠️" });
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("AnswerKey", keyFile);
      formData.append("BubbleTableName", tableName);
      formData.append("selectedKey", selectedKey);
      formData.append("questions", buildQuestionsParam(questionList));
      formData.append("positive", Number(positive));
      formData.append("negative", Number(negative));
      formData.append("percentage", percentage);
      formData.append("grade", grade);
      const headersToSend = [
        ...extraHeaders.filter((h) => h !== selectedKey),
        ...tableColumns.filter(isQuestionCol),
      ];
      if (headersToSend.length > 0)
        formData.append("selectedHeaders", headersToSend.join(","));

      const data = await generateResultExcel2(formData);
      const { headers, tableData, blob, url } = await toResult(data);

      if (!tableData.length) {
        toast("The result is empty. Check the table and answer key.", { icon: "⚠️" });
        return;
      }

      navigate("/app/result-table", {
        state: {
          tableHeaders: headers,
          tableData,
          resultBlob: blob,
          resultUrl: url,
        },
      });
    } catch (err) {
      console.error("Error generating result:", err);
      if (!err?.response)
        toast.error(err?.message || "Could not read the generated result.");
    } finally {
      setSubmitting(false);
    }
  };

  const tableLabel = tables.find((t) => t.value === tableName)?.label;
  const step1Done = !!(keyFile && tableName && selectedKey);
  const step2Done = questionList.length > 0;
  const step3Done = extraHeaders.length > 0;
  const rangeInProgress = !!(subject.trim() || startQ || endQ);

  const checklist = [
    { ok: !!keyFile, label: "Answer key", value: keyFile?.name },
    { ok: !!tableName, label: "Scan table", value: tableLabel },
    { ok: !!selectedKey, label: "Student key", value: selectedKey },
    {
      ok: step2Done,
      label: "Subject ranges",
      value: step2Done
        ? `${questionList.length} subject${questionList.length > 1 ? "s" : ""}`
        : "",
    },
  ];
  const doneCount = checklist.filter((c) => c.ok).length;
  const progress = Math.round((doneCount / checklist.length) * 100);

  const steps = [
    { n: 1, label: "Key and table", done: step1Done },
    { n: 2, label: "Subjects", done: step2Done },
    { n: 3, label: "Extra columns", done: step3Done, optional: true },
  ];

  return (
    <div className={ui.page}>
      <style>
        {`
          @keyframes rgPop { from { opacity: 0; transform: translateY(-4px) scale(0.98); } to { opacity: 1; transform: none; } }
          .rg-pop { animation: rgPop 0.14s ease-out both; }
          @media (prefers-reduced-motion: reduce) { .rg-pop { animation: none; } }
        `}
      </style>

      <div className={ui.wrap}>
        {/* Header band + step tracker */}
        <header className="relative mb-5 overflow-hidden rounded-2xl bg-linear-to-r from-[#EEF3FF] via-white to-[#E6EEFF] p-4 ring-1 ring-inset ring-blue-100 sm:p-5">
          <span aria-hidden className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-blue-400/15 blur-2xl" />
          <span aria-hidden className="pointer-events-none absolute -bottom-20 left-1/3 h-40 w-40 rounded-full bg-indigo-400/10 blur-2xl" />

          <div className="relative">
            <h1 className="m-0 text-xl font-semibold tracking-wide text-slate-900 sm:text-2xl">Result generation</h1>
            <p className="m-0 mt-1 text-sm text-slate-500">Match scanned sheets with the answer key and create marks.</p>
          </div>

          <ol className="relative m-0 mt-4 grid list-none grid-cols-3 gap-2 p-0 sm:gap-3">
            {steps.map((s) => (
              <li
                key={s.n}
                className={`flex items-center gap-2 rounded-xl bg-white px-2.5 py-2.5 shadow-sm ring-1 sm:gap-3 sm:px-3.5 ${
                  s.done ? "ring-emerald-200" : "ring-slate-100"
                }`}
              >
                <span
                  className={`grid size-7 shrink-0 place-items-center rounded-lg text-xs font-bold text-white ${
                    s.done ? "bg-emerald-600" : "bg-linear-to-br from-[#1047D5] to-[#3969FE]"
                  }`}
                >
                  {s.done ? <Icon name="check" size={14} /> : s.n}
                </span>
                <span className="min-w-0 text-xs font-semibold leading-tight text-slate-700 sm:text-[13px]">
                  {s.label}
                  {s.optional && <span className="hidden font-normal text-slate-400 sm:inline"> (optional)</span>}
                </span>
              </li>
            ))}
          </ol>
        </header>

        <div className={ui.grid}>
          <div className={ui.main}>
            {/* STEP 1 */}
            <section className={ui.card}>
              <StepHead
                n={1}
                done={step1Done}
                title="Answer key and scan table"
                hint="Upload the key, then choose the scans to check it against."
              />

              <div className={ui.stack}>
                <div className={ui.field}>
                  <span className={ui.label}>
                    Answer key<span className={ui.req}>*</span>
                  </span>

                  {keyFile ? (
                    <div className={ui.file}>
                      <span className={ui.fileIcon}>
                        <Icon name="file" />
                      </span>
                      <div className={ui.fileBody}>
                        <p className={ui.fileName}>{keyFile.name}</p>
                        <p className={ui.fileMeta}>
                          {formatSize(keyFile.size)} · {questionHeaders.length}{" "}
                          questions found
                        </p>
                      </div>
                      <button
                        type="button"
                        className={`${iconBtn} hover:bg-black/6 hover:text-slate-900`}
                        aria-label="Remove answer key"
                        onClick={clearKeyFile}
                      >
                        <Icon name="close" size={16} />
                      </button>
                    </div>
                  ) : (
                    <label
                      className={`${ui.dropBase} ${
                        errors.keyFile
                          ? "border-red-500 bg-red-50"
                          : dragOver
                            ? "border-blue-600 bg-blue-50"
                            : "border-slate-300 bg-slate-50/70 hover:border-blue-500 hover:bg-blue-50/60"
                      }`}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragOver(true);
                      }}
                      onDragLeave={() => setDragOver(false)}
                      onDrop={handleDrop}
                    >
                      <span className={ui.dropIcon}>
                        <Icon name="upload" size={20} />
                      </span>
                      <span className="min-w-0">
                        <p className={ui.dropTitle}>
                          {keyLoading
                            ? "Reading file…"
                            : "Drop the file here or browse"}
                        </p>
                        <p className={ui.dropSub}>
                          .csv, .xlsx or .xls, up to {MAX_FILE_MB} MB
                        </p>
                      </span>
                      <input
                        type="file"
                        hidden
                        accept={ALLOWED_EXT.join(",")}
                        onChange={handleKeyFile}
                        disabled={keyLoading}
                      />
                    </label>
                  )}
                  <FieldError message={errors.keyFile} />
                </div>

                <div className={ui.row2}>
                  <div className={ui.field}>
                    <label className={ui.label} htmlFor="rg-table">
                      Bubble scan table<span className={ui.req}>*</span>
                    </label>
                    <SearchSelect
                      id="rg-table"
                      value={tableName}
                      options={tableOptions}
                      invalid={!!errors.tableName}
                      disabled={tablesLoading}
                      placeholder={tablesLoading ? "Loading tables…" : "Select a table"}
                      searchPlaceholder="Search tables"
                      onChange={(v) => {
                        setTableName(v);
                        setError("tableName", "");
                        loadTableColumns(v);
                      }}
                    />
                    <FieldError message={errors.tableName} />
                    {tablesError && (
                      <p className={ui.error}>
                        {tablesError}{" "}
                        <button
                          type="button"
                          className={ui.linkBtn}
                          onClick={loadTables}
                        >
                          Retry
                        </button>
                      </p>
                    )}
                  </div>

                  <div className={ui.field}>
                    <label className={ui.label} htmlFor="rg-key">
                      Student key<span className={ui.req}>*</span>
                    </label>
                    <SearchSelect
                      id="rg-key"
                      value={selectedKey}
                      options={columnOptions}
                      invalid={!!errors.selectedKey}
                      disabled={!tableName || columnsLoading}
                      placeholder={
                        !tableName
                          ? "Select a table first"
                          : columnsLoading
                            ? "Loading columns…"
                            : "Select a column"
                      }
                      searchPlaceholder="Search columns"
                      onChange={(key) => {
                        setSelectedKey(key);
                        setExtraHeaders((prev) => prev.filter((h) => h !== key));
                        setError("selectedKey", "");
                      }}
                    />
                    <FieldError message={errors.selectedKey} />
                    {columnsError && <p className={ui.error}>{columnsError}</p>}
                    {!errors.selectedKey && !columnsError && (
                      <p className={ui.note}>
                        The column that identifies each student, such as roll
                        number.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* STEP 2 */}
            <section className={ui.card}>
              <StepHead
                n={2}
                done={step2Done}
                title="Subjects and marking"
                hint="Give each subject its own range of questions."
              />

              <div className={ui.row3}>
                <div className={ui.field}>
                  <label className={ui.label} htmlFor="rg-subject">
                    Subject<span className={ui.req}>*</span>
                  </label>
                  <input
                    id="rg-subject"
                    className={inputCls(false)}
                    value={subject}
                    placeholder="e.g. Maths"
                    onChange={(e) => setSubject(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleAddSubject()}
                  />
                </div>

                <div className={ui.field}>
                  <label className={ui.label} htmlFor="rg-start">
                    First question<span className={ui.req}>*</span>
                  </label>
                  <SearchSelect
                    id="rg-start"
                    value={startQ}
                    options={startOptions}
                    disabled={!keyFile}
                    placeholder={keyFile ? "Select" : "Upload key first"}
                    searchPlaceholder="Search, e.g. Q12"
                    onChange={(v) => {
                      setStartQ(v);
                      setEndQ("");
                    }}
                  />
                </div>

                <div className={ui.field}>
                  <label className={ui.label} htmlFor="rg-end">
                    Last question<span className={ui.req}>*</span>
                  </label>
                  <SearchSelect
                    id="rg-end"
                    value={endQ}
                    options={endOptions}
                    disabled={!startQ}
                    placeholder="Select"
                    searchPlaceholder="Search, e.g. Q40"
                    onChange={setEndQ}
                  />
                </div>
              </div>
              <FieldError message={errors.ranges} />

              <div className={ui.addRow}>
                <button
                  type="button"
                  className={btn.outline}
                  onClick={handleAddSubject}
                  disabled={submitting}
                >
                  <Icon name="plus" size={16} />
                  Add subject
                </button>
              </div>

              {/* Question map */}
              <div className={ui.mapBox}>
                <div className={ui.mapTop}>
                  <strong className="font-semibold">Question coverage</strong>
                  {questionHeaders.length > 0 && (
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-medium text-slate-500 ring-1 ring-slate-200">
                      {assignedCount} of {questionHeaders.length} assigned
                    </span>
                  )}
                </div>
                {questionHeaders.length === 0 ? (
                  <p className="text-[13px] text-slate-500 m-0">
                    Upload the answer key to see its questions here.
                  </p>
                ) : (
                  <div className={ui.map}>
                    {questionHeaders.map((q) => {
                      const n = getNum(q);
                      const owner = ownerMap.get(n);
                      const isPreview = previewSet.has(n) && owner === undefined;
                      return (
                        <span
                          key={q}
                          className={`${ui.cell} ${
                            isPreview
                              ? "bg-transparent shadow-[inset_0_0_0_2px_#2457e6]"
                              : "bg-[#dde2ec]"
                          }`}
                          title={
                            owner !== undefined
                              ? `${q}: ${questionList[owner].subject}`
                              : q
                          }
                          style={
                            owner !== undefined
                              ? {
                                  background:
                                    SUBJECT_COLORS[owner % SUBJECT_COLORS.length],
                                }
                              : undefined
                          }
                        />
                      );
                    })}
                  </div>
                )}
              </div>

              {questionList.length > 0 && (
                <ul className={ui.subjects}>
                  {questionList.map((q, idx) => (
                    <li key={q.id} className={ui.subject}>
                      <span
                        className="flex-none size-3 rounded"
                        style={{
                          background: SUBJECT_COLORS[idx % SUBJECT_COLORS.length],
                        }}
                      />
                      <span className={ui.subjectName}>{q.subject}</span>
                      <span className={ui.subjectRange}>
                        {q.startQ} to {q.endQ} ({getNum(q.endQ) - getNum(q.startQ) + 1})
                      </span>
                      <button
                        type="button"
                        className={`${iconBtn} hover:bg-red-50 hover:text-red-600`}
                        aria-label={`Remove ${q.subject}`}
                        onClick={() => handleDeleteSubject(q.id)}
                      >
                        <Icon name="trash" size={16} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              <hr className={ui.divider} />

              <h3 className={ui.subhead}>Marking scheme</h3>
              {/* Short single-line labels so both inputs always sit on the same line */}
              <div className="grid grid-cols-2 items-start gap-3.5 max-sm:grid-cols-1">
                <div className={ui.field}>
                  <label className={`${ui.label} !text-emerald-700`} htmlFor="rg-pos">
                    Correct answer marks
                  </label>
                  <input
                    id="rg-pos"
                    type="number"
                    min="0"
                    step="0.25"
                    className={`${inputCls(errors.positive)} tabular-nums`}
                    value={positive}
                    onChange={(e) => {
                      setPositive(e.target.value);
                      setError("positive", "");
                    }}
                  />
                  <FieldError message={errors.positive} />
                </div>
                <div className={ui.field}>
                  <label className={`${ui.label} !text-rose-600`} htmlFor="rg-neg">
                    Wrong answer deduction
                  </label>
                  <input
                    id="rg-neg"
                    type="number"
                    min="0"
                    step="0.25"
                    className={`${inputCls(errors.negative)} tabular-nums`}
                    value={negative}
                    onChange={(e) => {
                      setNegative(e.target.value);
                      setError("negative", "");
                    }}
                  />
                  <FieldError message={errors.negative} />
                </div>
              </div>

              <div className={ui.switches}>
                <label className={ui.switchLabel}>
                  <input
                    className={ui.switchInput}
                    type="checkbox"
                    checked={percentage}
                    onChange={() => setPercentage(!percentage)}
                  />
                  <span className={ui.switchTrack} />
                  Include percentage
                </label>
                <label className={ui.switchLabel}>
                  <input
                    className={ui.switchInput}
                    type="checkbox"
                    checked={grade}
                    onChange={() => setGrade(!grade)}
                  />
                  <span className={ui.switchTrack} />
                  Include grade
                </label>
              </div>
            </section>

            {/* STEP 3 */}
            <section className={ui.card}>
              <StepHead
                n={3}
                done={step3Done}
                title="Extra columns"
                hint="Add details from the scan table to each result row."
                optional
              />

              {!tableName ? (
                <p className={ui.empty}>Select a scan table to see its columns.</p>
              ) : columnsLoading ? (
                <p className={ui.empty}>Loading columns…</p>
              ) : headerOptions.length === 0 ? (
                <p className={ui.empty}>
                  {tableColumns.length === 0
                    ? "No columns available."
                    : "The student key is the only column in this table."}
                </p>
              ) : (
                <>
                  <div className={ui.colsBar}>
                    <span>
                      {extraHeaders.length} of {headerOptions.length} selected. The
                      student key is always included.
                    </span>
                    <button
                      type="button"
                      className={ui.linkBtn}
                      onClick={toggleAllHeaders}
                    >
                      {allHeadersChecked ? "Clear all" : "Select all"}
                    </button>
                  </div>
                  <div className={ui.chips}>
                    {headerOptions.map((h) => (
                      <label key={h} className="group relative">
                        <input
                          className={ui.chipInput}
                          type="checkbox"
                          checked={extraHeaders.includes(h)}
                          onChange={() => toggleHeader(h)}
                        />
                        <span className={ui.chipText}>{h}</span>
                      </label>
                    ))}
                  </div>
                </>
              )}
            </section>
          </div>

          {/* ───────────── SUMMARY ───────────── */}
          <aside className={ui.side}>
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_8px_30px_-12px_rgba(16,71,213,0.2)]">
              <div className="bg-linear-to-r from-[#1047D5] to-[#3969FE] px-5 py-4 text-white">
                <div className="flex items-baseline justify-between gap-3">
                  <h2 className="m-0 text-base font-semibold tracking-wide">Ready to generate?</h2>
                  <span className="text-sm font-semibold tabular-nums">{doneCount}/{checklist.length}</span>
                </div>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/25" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Setup progress">
                  <div className="h-full rounded-full bg-white transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `${progress}%` }} />
                </div>
              </div>

              <div className="p-5">
                <ul className={ui.checks}>
                  {checklist.map((c) => (
                    <li
                      key={c.label}
                      className={`flex items-start gap-2.5 text-[13.5px] ${c.ok ? "text-slate-900" : "text-slate-500"}`}
                    >
                      <span
                        className={`${ui.checkMark} ${c.ok ? "bg-emerald-600 border-emerald-600" : "border-slate-300"}`}
                      >
                        {c.ok && <Icon name="check" size={12} />}
                      </span>
                      <span className="min-w-0">
                        <span className="font-medium">{c.label}</span>
                        {c.value && <span className={ui.checkVal}>{c.value}</span>}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className={ui.facts}>
                  <div className="rounded-xl bg-emerald-50 px-3 py-2.5">
                    <b className="block text-[17px] tabular-nums text-emerald-700">+{positive || 0}</b>
                    <span className="text-xs text-slate-500">Correct</span>
                  </div>
                  <div className="rounded-xl bg-rose-50 px-3 py-2.5">
                    <b className="block text-[17px] tabular-nums text-rose-600">−{negative || 0}</b>
                    <span className="text-xs text-slate-500">Wrong</span>
                  </div>
                  <div className="rounded-xl bg-blue-50 px-3 py-2.5">
                    <b className="block text-[17px] tabular-nums text-blue-700">{extraHeaders.length}</b>
                    <span className="text-xs text-slate-500">Extra cols</span>
                  </div>
                </div>

                {rangeInProgress && (
                  <p className={ui.alert}>
                    You have a subject in progress. Click <b>Add subject</b> to save
                    it before generating.
                  </p>
                )}

                <button
                  type="button"
                  className={btn.primaryBlock}
                  onClick={handleProcess}
                  disabled={submitting || keyLoading}
                >
                  {submitting && <span className={ui.spin} />}
                  {submitting ? "Generating…" : "Generate result"}
                </button>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};

export default ResultGenerateUI;