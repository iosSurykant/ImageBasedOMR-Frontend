/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "react-hot-toast";
import {
  FiAlertTriangle,
  FiArrowLeft,
  FiCheck,
  FiCheckCircle,
  FiChevronLeft,
  FiChevronRight,
  FiEdit2,
  FiLayers,
  FiZoomIn,
  FiZoomOut,
} from "react-icons/fi";

import { getFinalizationTest, saveSheet } from "../../services/api/DFService"
import SheetPreview from "./components/SheetPreview";
import { WHOLE_SHEET_KEYS } from "./components/SheetPreview";
import QuestionsGrid from "./components/QuestionsGrid";
import UnsavedChangesModal from "./components/UnsavedChangesModal";
// Styles for the child components (QuestionsGrid, SheetPreview, UnsavedChangesModal)
import "./DataFinalization.css";

const LIST_PATH = "/app/data-finalization";
const ZOOMS = [50, 75, 100, 125, 150, 200, 250, 300, 400, 500];
const STATIC_DETAILS = [
  ["fileName", "File Name"],
  ["template", "Template"],
  ["createdBy", "Created By"],
  ["scanTime", "Scan Time"],
];
const QC_REQUIRES_NO_ISSUES = false;
const FOCUS_ZOOM = 250;
const QUESTION_COLS = 4; // the Recognized Questions grid has 4 questions per row (Up/Down jumps one row)

const clone = (v) => JSON.parse(JSON.stringify(v));

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";
const zoomBtn = `grid size-9 place-items-center rounded-lg text-slate-600 transition hover:bg-blue-50 hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent cursor-pointer ${focusRing}`;
const arrowBtn = `absolute top-1/2 z-[2] grid size-10 -translate-y-1/2 place-items-center rounded-full bg-linear-to-br from-[#1047D5] to-[#3969FE] text-white shadow-lg shadow-blue-600/30 transition hover:brightness-110 disabled:cursor-not-allowed disabled:bg-none disabled:bg-slate-400 disabled:opacity-60 disabled:shadow-none cursor-pointer max-sm:size-9 ${focusRing}`;

const Detail = ({ test }) => {
  const navigate = useNavigate();

  const [sheets, setSheets] = useState(test.sheets);
  const [index, setIndex] = useState(test.startIndex);
  const [draft, setDraft] = useState(() => clone(test.sheets[test.startIndex]));
  const [zoom, setZoom] = useState(100);
  const [editingField, setEditingField] = useState(null);
  const [editingQ, setEditingQ] = useState(null);
  const [active, setActive] = useState(null);
  const [saving, setSaving] = useState(false);
  const scrollRef = useRef(null);
  const zoomAnchor = useRef(null);
  const focusPending = useRef(false);
  const qScroll = useRef(null);
  const [pendingTo, setPendingTo] = useState(null);

  const last = sheets.length - 1;
  const dirty = JSON.stringify(draft) !== JSON.stringify(sheets[index]);
  const completed = sheets.filter((s) => s.status === "Complete").length;
  const issues = draft.answers.filter((a) => a.issue).length;
  const progress = sheets.length ? Math.round((completed / sheets.length) * 100) : 0;

  const open = (to, list = sheets) => {
    setIndex(to);
    setDraft(clone(list[to]));
    setEditingField(null);
    setEditingQ(null);
    setActive(list[to].answers.length ? { kind: "q", q: 0 } : null);
    if (qScroll.current) qScroll.current.scrollTop = 0;
    setPendingTo(null);
  };

  const saveDraft = async () => {
    const hasIssue = draft.answers.some((a) => a.issue);
    const next = { ...draft, status: QC_REQUIRES_NO_ISSUES && hasIssue ? "Pending" : "Complete" };
    setSaving(true);
    try {
      await saveSheet(next, test.tableName);
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || "Could not save the sheet");
      return null;
    } finally {
      setSaving(false);
    }
    const list = sheets.map((s, i) => (i === index ? next : s));
    setSheets(list);
    setDraft(clone(next));
    return { next, list };
  };

  const requestGo = (to) => {
    if (to < 0 || to > last) return;
    if (dirty) setPendingTo(to);
    else open(to);
  };

  const nextAndSave = async () => {
    const saved = await saveDraft();
    if (!saved) return;

    if (index < last) {
      if (saved.next.status === "Pending") {
        // react-hot-toast has no toast.info, so use the base toast with an icon
        toast("Saved. Some answers still need a manual check.", { icon: "ℹ️" });
      } else {
        toast.success("Sheet saved");
      }

      open(index + 1, saved.list);
      return;
    }

    const left = saved.list.filter((s) => s.status !== "Complete").length;

    if (
      left > 0 &&
      !window.confirm(`${left} sheet${left === 1 ? " is" : "s are"} not completed yet. Finish anyway?`)
    ) {
      return;
    }

    toast.success("All sheets saved successfully!");
    navigate(LIST_PATH);
  };

  const saveAndContinue = async () => {
    const saved = await saveDraft();
    if (saved) open(pendingTo, saved.list);
  };

  const pickQuestion = (q) => {
    setActive({ kind: "q", q });
    setEditingQ(q);
  };
  const selectField = (key) => setActive({ kind: "field", key });
  const activeQ = active && active.kind === "q" ? active.q : null;
  const activeField = active && active.kind === "field" ? active.key : null;

  const focusOn = () => {
    const el = scrollRef.current;
    const target = el ? el.querySelector(".df-sheet-active") : null;
    if (!el || !target || !el.scrollTo) return;
    const box = el.getBoundingClientRect();
    const r = target.getBoundingClientRect();
    el.scrollTo({
      top: Math.max(0, el.scrollTop + (r.top - box.top) + r.height / 2 - el.clientHeight / 2),
      left: Math.max(0, el.scrollLeft + (r.left - box.left) + r.width / 2 - el.clientWidth / 2),
      behavior: "smooth",
    });
  };

  useEffect(() => {
    if (!active) return;
    const whole = active.kind === "field" && WHOLE_SHEET_KEYS.includes(active.key);
    const target = Math.max(zoom, whole ? 0 : FOCUS_ZOOM);
    if (target !== zoom) {
      focusPending.current = true;
      setZoom(target);
    } else {
      focusOn();
    }
  }, [active]);

  useEffect(() => {
    if (!focusPending.current) return;
    focusPending.current = false;
    focusOn();
  }, [zoom]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return undefined;
    let sum = 0;
    const onWheel = (e) => {
      if (!e.altKey) return;
      e.preventDefault();
      sum += e.deltaY || e.deltaX;
      if (Math.abs(sum) < 50) return;
      const dir = sum < 0 ? 1 : -1;
      sum = 0;
      const box = el.getBoundingClientRect();
      const cx = e.clientX - box.left;
      const cy = e.clientY - box.top;
      zoomAnchor.current = { fx: (el.scrollLeft + cx) / (el.scrollWidth || 1), fy: (el.scrollTop + cy) / (el.scrollHeight || 1), cx, cy };
      setZoom((z) => ZOOMS[Math.max(0, Math.min(ZOOMS.length - 1, ZOOMS.indexOf(z) + dir))]);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  useLayoutEffect(() => {
    const el = scrollRef.current;
    const a = zoomAnchor.current;
    if (!el || !a) return;
    zoomAnchor.current = null;
    el.scrollLeft = a.fx * el.scrollWidth - a.cx;
    el.scrollTop = a.fy * el.scrollHeight - a.cy;
  }, [zoom]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || pendingTo !== null) return;

      const t = e.target;
      const tag = t && t.tagName;
      const inAnswerInput = tag === "INPUT" && t.classList.contains("df-q-input");
      const inOtherField = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (t && t.isContentEditable);
      if (inOtherField && !inAnswerInput) return;

      const total = draft.answers.length;
      const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: QUESTION_COLS, ArrowUp: -QUESTION_COLS }[e.key];

      if (step !== undefined) {
        if (!total) return;
        e.preventDefault();
        const to = activeQ === null ? 0 : Math.max(0, Math.min(total - 1, activeQ + step));
        setActive({ kind: "q", q: to });
        if (editingQ !== null) {
          // close the old input first, then open the new one (avoids the blur closing it again)
          setEditingQ(null);
          setTimeout(() => setEditingQ(to), 0);
        }
        return;
      }

      if (e.key === "Enter" && activeQ !== null && !inAnswerInput && tag !== "BUTTON") {
        e.preventDefault();
        setEditingQ(activeQ);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeQ, editingQ, draft.answers.length, pendingTo]);

  const setFieldValue = (i, raw) =>
    setDraft((d) => ({
      ...d,
      fields: d.fields.map((f, n) => (n !== i ? f : { ...f, value: f.valueType === "digits" ? raw.replace(/\D/g, "") : raw })),
    }));

  const setAnswer = (q, raw) =>
    setDraft((d) => ({
      ...d,
      answers: d.answers.map((a, i) => (i !== q ? a : raw ? { value: raw, issue: null } : { value: "-", issue: "blank" })),
    }));

  const zoomStep = (dir) => {
    const at = ZOOMS.indexOf(zoom);
    setZoom(ZOOMS[Math.max(0, Math.min(ZOOMS.length - 1, at + dir))]);
  };

  const details = [
    ...STATIC_DETAILS.map(([key, label]) => ({ key, label, value: draft[key], editable: false })),
    ...draft.fields.map((f, i) => ({ key: f.key, label: f.label, value: f.value, editable: true, index: i, maxLen: f.maxLen })),
  ];

  const isLast = index === last;

  return (
    <div className="df-page pb-4 font-['outfit']">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_8px_30px_-12px_rgba(16,71,213,0.15)] sm:p-6">
        {/* Header band */}
        <div className="relative mb-5 overflow-hidden rounded-2xl bg-linear-to-r from-[#EEF3FF] via-white to-[#E6EEFF] p-4 ring-1 ring-inset ring-blue-100 sm:p-5">
          <span aria-hidden className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-blue-400/15 blur-2xl" />
          <span aria-hidden className="pointer-events-none absolute -bottom-20 left-1/3 h-40 w-40 rounded-full bg-indigo-400/10 blur-2xl" />

          <div className="relative flex items-start gap-3">
            <button
              type="button"
              aria-label="Back to the list"
              onClick={() => navigate(LIST_PATH)}
              className={`grid size-10 shrink-0 place-items-center rounded-xl bg-white text-slate-600 shadow-sm ring-1 ring-slate-200 transition hover:bg-slate-50 hover:text-blue-600 cursor-pointer ${focusRing}`}
            >
              <FiArrowLeft size={18} />
            </button>
            <div className="min-w-0 flex-1">
              <h2 className="m-0 truncate text-xl font-semibold tracking-wide text-slate-900 sm:text-2xl" title={test.title}>{test.title}</h2>
              <p className="m-0 mt-1 text-sm text-slate-500">Check each sheet, fix any answers, then save and move on.</p>
            </div>
            <span
              role="status"
              className={`hidden shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium ring-1 ring-inset sm:inline-flex ${
                dirty ? "bg-amber-50 text-amber-700 ring-amber-200" : "bg-emerald-50 text-emerald-700 ring-emerald-200"
              }`}
            >
              {dirty ? "Unsaved changes" : (<><FiCheck size={13} /> All changes saved</>)}
            </span>
          </div>

          <div className="relative mt-5 grid grid-cols-3 gap-2 sm:gap-3">
            <div className="relative overflow-hidden rounded-xl bg-white p-3 shadow-sm ring-1 ring-slate-100 sm:p-4">
              <span aria-hidden className="absolute inset-x-0 top-0 h-1 bg-linear-to-r from-[#1047D5] to-[#3969FE]" />
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="m-0 text-xl font-semibold leading-none text-slate-900 tabular-nums sm:text-2xl">{sheets.length}</p>
                  <p className="m-0 mt-2 text-xs font-medium text-slate-500">Total sheets</p>
                </div>
                <span className="hidden size-10 place-items-center rounded-xl bg-blue-50 text-blue-600 sm:grid"><FiLayers size={18} /></span>
              </div>
            </div>

            <div className="relative overflow-hidden rounded-xl bg-white p-3 shadow-sm ring-1 ring-slate-100 sm:p-4">
              <span aria-hidden className="absolute inset-x-0 top-0 h-1 bg-linear-to-r from-emerald-500 to-teal-500" />
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="m-0 text-xl font-semibold leading-none text-slate-900 tabular-nums sm:text-2xl">{completed}</p>
                  <p className="m-0 mt-2 text-xs font-medium text-slate-500">Completed</p>
                </div>
                <span className="hidden size-10 place-items-center rounded-xl bg-emerald-50 text-emerald-600 sm:grid"><FiCheckCircle size={18} /></span>
              </div>
            </div>

            <div className="relative overflow-hidden rounded-xl bg-white p-3 shadow-sm ring-1 ring-slate-100 sm:p-4">
              <span aria-hidden className={`absolute inset-x-0 top-0 h-1 bg-linear-to-r ${issues > 0 ? "from-violet-500 to-indigo-500" : "from-slate-300 to-slate-300"}`} />
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="m-0 text-xl font-semibold leading-none text-slate-900 tabular-nums sm:text-2xl">{issues}</p>
                  <p className="m-0 mt-2 text-xs font-medium text-slate-500">To review here</p>
                </div>
                <span className={`hidden size-10 place-items-center rounded-xl sm:grid ${issues > 0 ? "bg-violet-50 text-violet-600" : "bg-slate-100 text-slate-400"}`}><FiAlertTriangle size={18} /></span>
              </div>
            </div>
          </div>

          <div className="relative mt-4 flex items-center gap-3">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-blue-100" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Sheets completed">
              <div className="h-full rounded-full bg-linear-to-r from-[#1047D5] to-[#3969FE] transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `${progress}%` }} />
            </div>
            <span className="text-xs font-medium tabular-nums text-slate-500">{progress}% done</span>
            <span
              role="status"
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium ring-1 ring-inset sm:hidden ${
                dirty ? "bg-amber-50 text-amber-700 ring-amber-200" : "bg-emerald-50 text-emerald-700 ring-emerald-200"
              }`}
            >
              {dirty ? "Unsaved" : (<><FiCheck size={11} /> Saved</>)}
            </span>
          </div>
        </div>

        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
          {/* ───────── Sheet viewer ───────── */}
          <section className="min-w-0" aria-label="Scanned sheet">
            <div className="mb-3 flex items-center justify-center gap-3">
              <div className="inline-flex items-center gap-1 rounded-xl bg-white p-1 shadow-sm ring-1 ring-slate-200">
                <button type="button" className={zoomBtn} aria-label="Zoom out" disabled={zoom === ZOOMS[0]} onClick={() => zoomStep(-1)}>
                  <FiZoomOut size={16} />
                </button>
                <select
                  value={zoom}
                  onChange={(e) => setZoom(Number(e.target.value))}
                  aria-label="Zoom"
                  className="h-9 cursor-pointer rounded-lg border-0 bg-slate-50 px-2 text-sm font-semibold text-slate-700 outline-none focus:ring-2 focus:ring-blue-100"
                >
                  {ZOOMS.map((z) => (
                    <option key={z} value={z}>{z}%</option>
                  ))}
                </select>
                <button type="button" className={zoomBtn} aria-label="Zoom in" disabled={zoom === ZOOMS[ZOOMS.length - 1]} onClick={() => zoomStep(1)}>
                  <FiZoomIn size={16} />
                </button>
              </div>
              <span className="hidden text-xs text-slate-400 md:inline">Alt + scroll on the sheet to zoom</span>
            </div>

            <div className="relative h-[65vh] min-h-[360px] overflow-hidden rounded-2xl bg-[#e9effd] ring-1 ring-blue-100 lg:h-[675px]">
              <button type="button" className={`${arrowBtn} left-3`} aria-label="Previous sheet" disabled={index === 0} onClick={() => requestGo(index - 1)}>
                <FiChevronLeft size={20} />
              </button>
              <div className="h-full overflow-auto p-4 text-center sm:p-6" ref={scrollRef}>
                <div className="df-sheet inline-block max-w-none bg-white shadow-[0_6px_24px_rgba(15,23,42,0.18)]" style={{ width: `${3.6 * zoom}px` }}>
                  <SheetPreview sheet={draft} active={active} onSelect={setActive} />
                </div>
              </div>
              <button type="button" className={`${arrowBtn} right-3`} aria-label="Next sheet" disabled={index === last} onClick={() => requestGo(index + 1)}>
                <FiChevronRight size={20} />
              </button>

              {pendingTo !== null && <UnsavedChangesModal onSave={saveAndContinue} onDiscard={() => open(pendingTo)} onCancel={() => setPendingTo(null)} />}
            </div>

            <div className="mt-3 text-center">
              <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                Sheet {index + 1} of {sheets.length}
              </span>
            </div>
          </section>

          {/* ───────── Side panel ───────── */}
          <aside className="flex min-w-0 flex-col gap-3.5">
            {issues > 0 && (
              <div role="alert" className="flex gap-3 rounded-2xl border border-violet-200 bg-violet-50 px-4 py-3 text-violet-800">
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white text-violet-600 shadow-sm">
                  <FiAlertTriangle size={16} aria-hidden="true" />
                </span>
                <div className="min-w-0 text-[13px]">
                  <strong className="block text-sm">Review required</strong>
                  <span className="text-violet-700">
                    {issues} {issues === 1 ? "response was" : "responses were"} not recognized with confidence. Check the highlighted answers.
                  </span>
                </div>
              </div>
            )}

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <h3 className="m-0 mb-2.5 text-sm font-semibold tracking-wide text-slate-900">Details</h3>
              <div className="flex flex-col gap-0.5">
                {details.map((d) => {
                  const isActive = activeField === d.key;
                  return (
                    <div
                      key={d.key}
                      onClick={() => selectField(d.key)}
                      className={`flex cursor-pointer items-center gap-2 rounded-lg py-1.5 pl-2.5 pr-1 text-sm transition ${
                        isActive ? "bg-blue-50 shadow-[inset_3px_0_0_#2563eb]" : "hover:bg-slate-50"
                      }`}
                    >
                      <button
                        type="button"
                        aria-pressed={isActive}
                        className={`m-0 w-24 shrink-0 cursor-pointer border-0 bg-transparent p-0 text-left text-[13px] ${
                          isActive ? "font-semibold text-blue-600" : "text-slate-500"
                        } ${focusRing}`}
                      >
                        {d.label}
                      </button>

                      {d.editable && editingField === d.key ? (
                        <input
                          className="h-8 min-w-0 flex-1 rounded-lg border border-blue-500 bg-white px-2.5 text-sm outline-none ring-2 ring-blue-100"
                          autoFocus
                          aria-label={d.label}
                          value={d.value}
                          maxLength={d.maxLen || 60}
                          onChange={(e) => setFieldValue(d.index, e.target.value)}
                          onBlur={() => setEditingField(null)}
                          onKeyDown={(e) => (e.key === "Enter" || e.key === "Escape") && setEditingField(null)}
                        />
                      ) : (
                        <span className="min-w-0 flex-1 truncate font-medium text-slate-800" title={d.value}>
                          {d.value}
                        </span>
                      )}

                      {d.editable && (
                        <button
                          type="button"
                          aria-label={`Edit ${d.label}`}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={(e) => {
                            e.stopPropagation();
                            selectField(d.key);
                            setEditingField(d.key);
                          }}
                          className={`grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg border-0 bg-transparent text-slate-400 transition hover:bg-white hover:text-blue-600 ${focusRing}`}
                        >
                          <FiEdit2 size={14} />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h3 className="m-0 text-sm font-semibold tracking-wide text-slate-900">Recognized questions</h3>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-500">
                  {draft.answers.length} total
                </span>
              </div>
              <div className="df-q-scroll" ref={qScroll}>
                <QuestionsGrid answers={draft.answers} editing={editingQ} active={activeQ} onPick={pickQuestion} onChange={setAnswer} onClose={() => setEditingQ(null)} />
              </div>
            </div>

            <div className="sticky bottom-3 z-10 flex gap-3 rounded-2xl bg-white/90 p-2 shadow-[0_-8px_24px_-12px_rgba(15,23,42,0.2)] ring-1 ring-slate-200 backdrop-blur max-lg:mb-1 lg:static lg:bg-transparent lg:p-0 lg:shadow-none lg:ring-0">
              <button
                type="button"
                disabled={index === 0}
                onClick={() => requestGo(index - 1)}
                className={`inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-blue-600 bg-white px-4 text-sm font-semibold text-blue-600 transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-white cursor-pointer ${focusRing}`}
              >
                <FiChevronLeft size={16} /> Previous
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={nextAndSave}
                className={`inline-flex h-11 flex-[1.4] items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-semibold text-white shadow-lg transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer ${
                  isLast
                    ? "bg-emerald-600 shadow-emerald-600/25 hover:bg-emerald-700"
                    : "bg-linear-to-r from-[#1047D5] to-[#3969FE] shadow-blue-600/25"
                } ${focusRing}`}
              >
                {saving ? (
                  <>
                    <span className="size-4 animate-spin rounded-full border-2 border-white/45 border-t-white motion-reduce:animate-none" /> Saving…
                  </>
                ) : isLast ? (
                  <><FiCheck size={16} /> Finish &amp; complete</>
                ) : (
                  <>Next &amp; save <FiChevronRight size={16} /></>
                )}
              </button>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};

const FinalizationDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [test, setTest] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    setTest(null);
    setError("");
    getFinalizationTest(id)
      .then((t) => alive && setTest(t))
      .catch((err) => alive && setError(err?.response?.data?.message || err?.message || "Could not load the test."));
    return () => {
      alive = false;
    };
  }, [id]);

  if (error) {
    return (
      <div className="df-page font-['outfit']" role="alert">
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-14 text-center shadow-sm">
          <span className="grid size-12 place-items-center rounded-full bg-rose-50 text-rose-500">
            <FiAlertTriangle size={22} />
          </span>
          <div>
            <p className="m-0 text-base font-semibold text-slate-800">Couldn't load the sheets</p>
            <p className="m-0 mt-1 text-sm text-slate-500">{error}</p>
          </div>
          <button
            type="button"
            onClick={() => navigate(LIST_PATH)}
            className={`inline-flex items-center gap-2 rounded-xl bg-linear-to-r from-[#1047D5] to-[#3969FE] px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-600/25 transition hover:brightness-110 cursor-pointer ${focusRing}`}
          >
            <FiArrowLeft size={16} /> Back to the list
          </button>
        </div>
      </div>
    );
  }

  if (!test) {
    return (
      <div className="df-page font-['outfit']" role="status" aria-label="Loading sheets">
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
          <div className="h-28 animate-pulse rounded-2xl bg-slate-50" />
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
            <div className="h-[420px] animate-pulse rounded-2xl bg-slate-50" />
            <div className="h-[420px] animate-pulse rounded-2xl bg-slate-50" />
          </div>
        </div>
      </div>
    );
  }

  return <Detail key={id} test={test} />;
};

export default FinalizationDetail;