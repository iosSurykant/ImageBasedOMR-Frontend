import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import { FiAlertTriangle, FiArrowLeft, FiCheck, FiChevronLeft, FiChevronRight, FiEdit2, FiZoomIn, FiZoomOut } from "react-icons/fi";
import { getFinalizationTest, saveSheet } from "./dataFinalizationApi";
import SheetPreview, { VIEW_H, VIEW_W, getTargetCenter } from "./components/SheetPreview";
import QuestionsGrid from "./components/QuestionsGrid";
import UnsavedChangesModal from "./components/UnsavedChangesModal";
import "./DataFinalization.css";

const LIST_PATH = "/app/data-finalization";
const ZOOMS = [50, 75, 100, 125, 150, 200];
const DETAIL_FIELDS = [
  ["fileName", "File Name"],
  ["template", "Template"],
  ["createdBy", "Created By"],
  ["scanTime", "Scan Time"],
  ["rollNumber", "Roll Number"],
  ["paperCode", "Paper Code"],
];
const DIGIT_FIELDS = { rollNumber: 8, paperCode: 5 };

// false: a saved sheet is QC "True" (the operator checked it; a blank answer can be a real blank).
// true : a sheet stays QC "False" while any answer is still blank / multiple.
const QC_REQUIRES_NO_ISSUES = false;

// Zoom level used when a question / field is selected (must be one of ZOOMS).
// Fields not listed here (fileName, createdBy, scanTime) refer to the whole sheet, so they don't zoom.
const FOCUS_ZOOM = { q: 150, template: 150, rollNumber: 150, paperCode: 150 };

const clone = (v) => JSON.parse(JSON.stringify(v));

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
  const [pendingTo, setPendingTo] = useState(null);

  const last = sheets.length - 1;
  const dirty = JSON.stringify(draft) !== JSON.stringify(sheets[index]);
  const completed = sheets.filter((s) => s.status === "Complete").length;
  const issues = draft.answers.filter((a) => a.issue).length;

  const open = (to, list = sheets) => {
    setIndex(to);
    setDraft(clone(list[to]));
    setEditingField(null);
    setEditingQ(null);
    setActive(null);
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

  // Next & Save on every sheet; on the last sheet the same button is "Finish & Complete"
  const nextAndSave = async () => {
    const saved = await saveDraft();
    if (!saved) return;

    if (index < last) {
      if (saved.next.status === "Pending") toast.info("Saved. Some answers still need a manual check.");
      else toast.success("Sheet saved");
      open(index + 1, saved.list);
      return;
    }

    const left = saved.list.filter((s) => s.status !== "Complete").length;
    if (left > 0 && !window.confirm(`${left} sheet${left === 1 ? " is" : "s are"} not completed yet. Finish anyway?`)) return;
    toast.success("All sheets saved");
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

  // scroll the viewer so the selected question / field is centered, using the given zoom level
  const focusOn = (z) => {
    const el = scrollRef.current;
    const at = getTargetCenter(active, draft.answers.length);
    if (!at || !el || !el.scrollTo) return;
    const width = 3.6 * z;
    const height = (width * VIEW_H) / VIEW_W;
    el.scrollTo({
      top: Math.max(0, 24 + (at.y / VIEW_H) * height - el.clientHeight / 2),
      left: Math.max(0, 24 + (at.x / VIEW_W) * width - el.clientWidth / 2),
      behavior: "smooth",
    });
  };

  // 1) selection changed: zoom in (never zoom out), or just scroll if already zoomed enough
  useEffect(() => {
    if (!active) return;
    const wanted = active.kind === "q" ? FOCUS_ZOOM.q : FOCUS_ZOOM[active.key] || 0;
    const target = Math.max(zoom, wanted);
    if (target !== zoom) {
      focusPending.current = true;
      setZoom(target);
    } else {
      focusOn(zoom);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  // 2) new zoom applied, the sheet now has its new size, so scroll to the target
  useEffect(() => {
    if (!focusPending.current) return;
    focusPending.current = false;
    focusOn(zoom);
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

  const setField = (key, value) => setDraft((d) => ({ ...d, [key]: value }));
  const setAnswer = (q, raw) =>
    setDraft((d) => ({
      ...d,
      answers: d.answers.map((a, i) => (i !== q ? a : raw ? { value: raw, issue: null } : { value: "-", issue: "blank" })),
    }));

  const zoomStep = (dir) => {
    const at = ZOOMS.indexOf(zoom);
    setZoom(ZOOMS[Math.max(0, Math.min(ZOOMS.length - 1, at + dir))]);
  };

  return (
    <div className="container-fluid pt-3 pb-4 df-page">
      <h2 className="df-title">{test.title}</h2>

      <div className="df-panel">
        <div className="df-bar">
          <div className="df-bar-left">
            <button type="button" className="df-back" aria-label="Back to the list" onClick={() => navigate(LIST_PATH)}>
              <FiArrowLeft size={16} />
            </button>
            <span className="df-bar-name">{test.templateName}</span>
            <span className="df-meta">Total Sheets: <b>{sheets.length}</b></span>
            <span className="df-meta">Completed: <b>{completed}</b></span>
            <span className={`df-save-state${dirty ? " is-dirty" : ""}`} role="status">
              {dirty ? "Unsaved changes" : (<><FiCheck size={12} /> All changes saved</>)}
            </span>
          </div>
        </div>

        <div className="df-body">
          <section className="df-viewer" aria-label="Scanned sheet">
            <div className="df-zoom">
              <button type="button" className="df-icon-btn" aria-label="Zoom out" disabled={zoom === ZOOMS[0]} onClick={() => zoomStep(-1)}>
                <FiZoomOut size={15} />
              </button>
              <select value={zoom} onChange={(e) => setZoom(Number(e.target.value))} aria-label="Zoom">
                {ZOOMS.map((z) => (
                  <option key={z} value={z}>{z}%</option>
                ))}
              </select>
              <button type="button" className="df-icon-btn" aria-label="Zoom in" disabled={zoom === ZOOMS[ZOOMS.length - 1]} onClick={() => zoomStep(1)}>
                <FiZoomIn size={15} />
              </button>
              <span className="df-zoom-hint">Alt + scroll on the sheet to zoom</span>
            </div>

            <div className="df-stage">
              <button type="button" className="df-arrow df-arrow--left" aria-label="Previous sheet" disabled={index === 0} onClick={() => requestGo(index - 1)}>
                <FiChevronLeft size={20} />
              </button>
              <div className="df-stage-scroll" ref={scrollRef}>
                <div className="df-sheet" style={{ width: `${3.6 * zoom}px` }}>
                  <SheetPreview sheet={draft} active={active} onSelect={setActive} />
                </div>
              </div>
              <button type="button" className="df-arrow df-arrow--right" aria-label="Next sheet" disabled={index === last} onClick={() => requestGo(index + 1)}>
                <FiChevronRight size={20} />
              </button>

              {pendingTo !== null && <UnsavedChangesModal onSave={saveAndContinue} onDiscard={() => open(pendingTo)} onCancel={() => setPendingTo(null)} />}
            </div>
            <div className="df-sheet-count">Sheet {index + 1} of {sheets.length}</div>
          </section>

          <aside className="df-side">
            {issues > 0 && (
              <div className="df-review" role="alert">
                <FiAlertTriangle size={16} aria-hidden="true" />
                <div>
                  <strong>Review Required</strong>
                  <span>{issues} {issues === 1 ? "response was" : "responses were"} not recognized with confidence. Check the highlighted answers.</span>
                </div>
              </div>
            )}

            <div className="df-card">
              <div className="df-card-title">Details</div>
              {DETAIL_FIELDS.map(([key, label]) => {
                const isEditable = ["rollNumber", "paperCode"].includes(key);

                return (
                  <div
                    className={`df-detail${activeField === key ? " df-detail--active" : ""}`}
                    key={key}
                    onClick={() => selectField(key)}
                  >
                    <button
                      type="button"
                      className="df-detail-label"
                      aria-pressed={activeField === key}
                      onClick={() => selectField(key)}
                    >
                      {label} :
                    </button>

                    {isEditable && editingField === key ? (
                      <input
                        className="df-detail-input"
                        autoFocus
                        aria-label={label}
                        value={draft[key]}
                        maxLength={DIGIT_FIELDS[key] || 60}
                        onChange={(e) =>
                          setField(
                            key,
                            DIGIT_FIELDS[key]
                              ? e.target.value.replace(/\D/g, "")
                              : e.target.value,
                          )
                        }
                        onBlur={() => setEditingField(null)}
                        onKeyDown={(e) =>
                          (e.key === "Enter" || e.key === "Escape") &&
                          setEditingField(null)
                        }
                      />
                    ) : (
                      <span className="df-detail-value" title={draft[key]}>
                        {draft[key]}
                      </span>
                    )}

                    {isEditable && (
                      <button
                        type="button"
                        className="df-icon-btn"
                        aria-label={`Edit ${label}`}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          selectField(key);
                          setEditingField(key);
                        }}
                      >
                        <FiEdit2 size={13} />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="df-card">
              <div className="df-card-title">Recognized Questions</div>
              <div className="df-q-scroll">
                <QuestionsGrid answers={draft.answers} editing={editingQ} active={activeQ} onPick={pickQuestion} onChange={setAnswer} onClose={() => setEditingQ(null)} />
              </div>
            </div>

            <div className="df-actions">
              <button type="button" className="df-btn df-btn--outline" disabled={index === 0} onClick={() => requestGo(index - 1)}>
                <FiChevronLeft size={14} /> Previous
              </button>
              <button type="button" className={`df-btn ${index === last ? "df-btn--green" : "df-btn--primary"}`} disabled={saving} onClick={nextAndSave}>
                {index === last ? (
                  <><FiCheck size={14} /> Finish &amp; Complete</>
                ) : (
                  <>Next &amp; Save <FiChevronRight size={14} /></>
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
      <div className="container-fluid pt-3 df-page text-center py-5" role="alert">
        <div style={{ fontWeight: 700 }}>Couldn't load the sheets</div>
        <div style={{ margin: "6px 0 14px" }}>{error}</div>
        <button type="button" className="df-btn df-btn--outline" onClick={() => navigate(LIST_PATH)}>Back to the list</button>
      </div>
    );
  }

  if (!test) {
    return (
      <div className="container-fluid pt-3 df-page text-center py-5" role="status">
        Loading sheets...
      </div>
    );
  }

  return <Detail key={id} test={test} />;
};

export default FinalizationDetail;