import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import NormalHeader from "components/Headers/NormalHeader";
import Pagination from "common/Pagination";
// Final image URL = REACT_APP_BACKEND_URL (.env) + the image link from the
// response. Change the address in .env only. See common/buildImageUrl.js.
import { buildImageUrl } from "common/buildImageUrl";
import "./ResultList.css";

// ─── Column detection (the backend column names can differ) ─────────────────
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

/** "Hindi_Correct" or "Correct_Hindi" → { name: "Hindi", kind: "correct" } */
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
  return {
    name,
    kind: k.startsWith("c") ? "correct" : k.startsWith("m") ? "marks" : "wrong",
  };
};

const PAGE_SIZE = 10;

/** 14.000000000000002 → 14 ; 85.456 → 85.46 */
const fmt = (v) => {
  if (v === "" || v == null) return v;
  const n = Number(v);
  return Number.isFinite(n) && String(v).includes(".")
    ? String(Math.round(n * 100) / 100)
    : v;
};
const isQCol = (h) => /^q\d+$/i.test(h.trim());
const isIdCol = (h) => /^(id|sr)$/i.test(h.trim());

// ─── Small icons ─────────────────────────────────────────────────────────────
const ReportIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="4" y="3" width="16" height="18" rx="2" />
    <path d="M8 8h8M8 12h8M8 16h5" />
  </svg>
);
const TrendIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 17l6-6 4 4 8-8" />
    <path d="M15 7h6v6" />
  </svg>
);

// ─── Component ───────────────────────────────────────────────────────────────
const ResultList = () => {
  const navigate = useNavigate();
  const { state } = useLocation();

  const headers = useMemo(() => state?.tableHeaders || [], [state]);
  const rows = useMemo(() => state?.tableData || [], [state]);

  const [page, setPage] = useState(1);
  const [activeIndex, setActiveIndex] = useState(null);
  const [imgFailed, setImgFailed] = useState(false);
  const [fullView, setFullView] = useState(false); // image full screen
  const [zoomed, setZoomed] = useState(false); // actual size inside full screen

  // Work out which column is which, once
  const cols = useMemo(() => {
    const imageCol = findImageColumn(headers, rows);
    const listHeaders = headers.filter((h) => h !== imageCol);
    const rollCol = listHeaders[0];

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

    const subjectCols = new Set(
      Object.values(subjects).flatMap((o) => Object.values(o)),
    );
    const qCols = listHeaders.filter(isQCol);
    // The list stays short: no per-question answers, no per-subject split
    const tableHeaders = listHeaders.filter(
      (h) => !isQCol(h) && !subjectCols.has(h) && !isIdCol(h),
    );
    const detailCols = listHeaders.filter(
      (h) => !used.has(h) && !isQCol(h) && !isIdCol(h),
    );
    return { imageCol, listHeaders, tableHeaders, rollCol, stats, subjects, detailCols, qCols };
  }, [headers, rows]);

  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const start = (page - 1) * PAGE_SIZE;
  const pageRows = rows.slice(start, start + PAGE_SIZE);

  const active = activeIndex !== null ? rows[activeIndex] : null;

  useEffect(() => {
    if (!active) return undefined;
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      if (fullView) {
        setFullView(false);
        setZoomed(false);
      } else {
        setActiveIndex(null);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [active, fullView]);

  const openRow = (index) => {
    setImgFailed(false);
    setFullView(false);
    setZoomed(false);
    setActiveIndex(index);
  };

  if (!rows.length) {
    return (
      <div className="result-page rt-page">
        <NormalHeader />
        <div className="rt-wrap">
          <div className="rt-card rt-empty">
            <p className="rt-card-title">No result to show</p>
            <p className="rt-muted">
              The result is cleared when the page is refreshed. Generate it again.
            </p>
            <button type="button" className="rt-link" onClick={() => navigate("/app/result-generation")}>
              Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  const imageUrl =
    active && cols.imageCol && active[cols.imageCol]
      ? buildImageUrl(active[cols.imageCol])
      : "";

  const statCells = [
    ["total", "Total Marks", ""],
    ["correct", "Correct", "ok"],
    ["wrong", "Wrong", "bad"],
    ["percent", "Percent", ""],
    ["grade", "Grade", ""],
  ].filter(([key]) => cols.stats[key]);

  const subjectRows = Object.entries(cols.subjects);

  return (
    <div className="result-page rt-page">
      <NormalHeader />

      <div className="rt-wrap">
        <div className="rt-card">
          <div className="rt-head">
            <p className="rt-card-title">Result List</p>
            <button type="button" className="rt-link" onClick={() => navigate(-1)}>
              Back
            </button>
          </div>

          <div className="rt-scroll">
            <table className="rt-table">
              <thead>
                <tr>
                  <th>#</th>
                  {cols.tableHeaders.map((h) => (
                    <th key={h}>{h}</th>
                  ))}
                  {cols.imageCol && <th>Action</th>}
                </tr>
              </thead>
              <tbody>
                {pageRows.map((row, i) => (
                  <tr key={start + i}>
                    <td data-label="#">{start + i + 1}</td>
                    {cols.tableHeaders.map((h, c) => (
                      <td key={h} data-label={h} className={c === 0 ? "rt-strong" : ""}>
                        {fmt(row[h])}
                      </td>
                    ))}
                    {cols.imageCol && (
                      <td data-label="Action" className="rt-action">
                        <button type="button" className="rt-view" onClick={() => openRow(start + i)}>
                          View
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="rt-foot">
            <span className="rt-count">
              Showing {start + 1} to {Math.min(start + PAGE_SIZE, rows.length)} of {rows.length} results
            </span>
            <Pagination
              currentPage={page}
              totalPages={pageCount}
              onPageChange={setPage}
              className="my-0"
            />
          </div>
        </div>
      </div>

      {/* ───────── Report card ───────── */}
      {active && (
        <div className="rt-overlay" onClick={() => setActiveIndex(null)}>
          <div
            className="rt-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Report card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="rt-modal-head">
              <span className="rt-ico"><ReportIcon /></span>
              <div>
                <h3 className="rt-modal-title">Report Card</h3>
                <p className="rt-modal-sub">Roll Number : {active[cols.rollCol]}</p>
              </div>
              <button type="button" className="rt-close" aria-label="Close" onClick={() => setActiveIndex(null)}>
                ×
              </button>
            </div>

            <div className="rt-modal-body">
              <div className="rt-sheet">
                {!imageUrl || imgFailed ? (
                  <div className="rt-sheet-fail">
                    <p>The scanned sheet could not be loaded.</p>
                    {imageUrl && (
                      <>
                        <a href={imageUrl} target="_blank" rel="noreferrer">
                          Open it directly
                        </a>
                        <p className="rt-url">{imageUrl}</p>
                      </>
                    )}
                  </div>
                ) : (
                  <>
                    <img src={imageUrl} alt="Scanned OMR sheet" onError={() => setImgFailed(true)} />
                    <button
                      type="button"
                      className="rt-expand"
                      onClick={() => setFullView(true)}
                    >
                      Full screen
                    </button>
                  </>
                )}
              </div>

              <div className="rt-side">
                {(statCells.length > 0 || subjectRows.length > 0) && (
                  <section className="rt-panel">
                    <div className="rt-panel-head">
                      <span className="rt-ico sm"><TrendIcon /></span>
                      <h4>Exam Results Summary</h4>
                    </div>

                    {statCells.length > 0 && (
                      <>
                        <p className="rt-stat-title">Overall Statistics</p>
                        <div className="rt-stats">
                          {statCells.map(([key, label, tone]) => (
                            <div key={key} className="rt-stat">
                              <span>{label}</span>
                              <b className={tone}>{fmt(active[cols.stats[key]]) || "-"}</b>
                            </div>
                          ))}
                        </div>
                      </>
                    )}

                    {subjectRows.length > 0 && (
                      <div className="rt-sub-wrap">
                        <table className="rt-sub-table">
                          <thead>
                            <tr>
                              <th>Subject</th>
                              <th>Correct</th>
                              <th>Wrong</th>
                              <th>Marks</th>
                            </tr>
                          </thead>
                          <tbody>
                            {subjectRows.map(([name, c]) => (
                              <tr key={name}>
                                <td>{name}</td>
                                <td>{c.correct ? fmt(active[c.correct]) : "-"}</td>
                                <td>{c.wrong ? fmt(active[c.wrong]) : "-"}</td>
                                <td>{c.marks ? fmt(active[c.marks]) : "-"}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </section>
                )}

                <section className="rt-details">
                  <h4>Details</h4>
                  <dl>
                    <div><dt>ID</dt><dd>: {activeIndex + 1}</dd></div>
                    {cols.detailCols.map((h) => {
                      let v = fmt(active[h]);
                      const isStatus = /status/i.test(h);
                      if (isStatus && /^true$/i.test(String(v))) v = "Checked";
                      const good = isStatus && /check|success|done|pass|complete|true/i.test(String(v));
                      return (
                        <div key={h}>
                          <dt>{h}</dt>
                          <dd className={good ? "ok" : ""}>: {v === "" ? "-" : v}</dd>
                        </div>
                      );
                    })}
                  </dl>
                </section>

                {cols.qCols.length > 0 && (
                  <section className="rt-details">
                    <h4>Marked answers</h4>
                    <div className="rt-answers">
                      {cols.qCols.map((h) => (
                        <span key={h} className="rt-ans">
                          <i>{h.replace(/^q/i, "")}</i>
                          {active[h] === "" ? "-" : active[h]}
                        </span>
                      ))}
                    </div>
                  </section>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ───────── Full-screen image ───────── */}
      {active && fullView && imageUrl && (
        <div
          className="rt-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label="Scanned sheet, full screen"
        >
          <div className="rt-lightbox-bar">
            <span>Roll Number : {active[cols.rollCol]}</span>
            <div>
              <button type="button" onClick={() => setZoomed((z) => !z)}>
                {zoomed ? "Fit to screen" : "Actual size"}
              </button>
              <button
                type="button"
                aria-label="Close full screen"
                onClick={() => {
                  setFullView(false);
                  setZoomed(false);
                }}
              >
                ×
              </button>
            </div>
          </div>
          <div className={`rt-lightbox-stage ${zoomed ? "is-zoomed" : ""}`}>
            <img src={imageUrl} alt="Scanned OMR sheet" onClick={() => setZoomed((z) => !z)} />
          </div>
        </div>
      )}
    </div>
  );
};

export default ResultList;