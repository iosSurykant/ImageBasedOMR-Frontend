import React, { useEffect, useState } from "react";
import { buildImageUrl } from "common/buildImageUrl";

export { buildImageUrl }; // keeps old imports working

const C = { line: "#e5e7eb", soft: "#f3f4f8", text: "#111827", muted: "#6b7280", blue: "#3b5bdb", green: "#16a34a", red: "#dc2626" };
const box = { border: `1px solid ${C.line}`, borderRadius: 12 };
const cell = { padding: "12px 16px", fontSize: 14, textAlign: "left", border: 0 };
const LABELS = { id: "ID", username: "Username", livetime: "LiveTime" };

const findKey = (row, name) => Object.keys(row).find((k) => k.toLowerCase() === name.toLowerCase());
const percent = (v) => {
  const n = Number(String(v ?? "").replace(/%/g, "").trim());
  return v !== "" && Number.isFinite(n) ? `${+n.toFixed(2)}%` : v ?? "";
};

const Icon = ({ d }) => (
  <div style={{ width: 40, height: 40, borderRadius: 10, background: "#eaf0ff", display: "grid", placeItems: "center", flexShrink: 0 }}>
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={C.blue} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  </div>
);

const Stat = ({ label, value, color }) => (
  <div style={{ flex: "1 1 70px" }}>
    <div style={{ fontSize: 13, color: C.muted, marginBottom: 4 }}>{label}</div>
    <div style={{ fontSize: 17, fontWeight: 700, color }}>{value === undefined || value === "" ? "–" : value}</div>
  </div>
);

/** props: row (header -> value), headers (column order), onClose, baseUrl (optional) */
const ResultReportModal = ({ row, headers = [], onClose, baseUrl }) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose?.();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => setImgFailed(false), [row]);

  if (!row) return null;

  const cols = headers.length ? headers : Object.keys(row);
  const get = (name) => row[findKey(row, name)];
  const isQ = (h) => /^q\d+$/i.test(h);
  const fileKey = findKey(row, "FileName");
  const imageUrl = buildImageUrl(fileKey ? row[fileKey] : "", baseUrl || undefined);

  const skip = /_(correct|wrong|marks)$|^total(correct|wrong|marks)$|^(percentage|grade|sr)$/i;
  const idKey = cols.find((h) => h !== fileKey && !isQ(h) && !skip.test(h));

  const subjects = cols
    .map((h) => h.match(/^(.*)_correct$/i)?.[1])
    .filter(Boolean)
    .map((s) => ({ name: s, correct: get(`${s}_Correct`), wrong: get(`${s}_Wrong`), marks: get(`${s}_Marks`) }));

  const details = cols.filter(
    (h) => h !== fileKey && h !== idKey && !isQ(h) && !skip.test(h) && String(row[h] ?? "").trim() !== "",
  );

  const grade = get("Grade");
  const detailValue = (h) => {
    const v = String(row[h]);
    const ok = h.toLowerCase() === "status" && v.toLowerCase() === "true";
    return <span style={{ color: ok ? C.green : C.text, fontWeight: ok ? 500 : 400 }}>{ok ? "Checked" : v}</span>;
  };

  return (
    <div
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      style={{ position: "fixed", inset: 0, background: "rgba(17,24,39,.5)", zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", padding: 12 }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ background: "#fff", borderRadius: 16, width: "min(1100px, 100%)", height: "min(92vh, 820px)", display: "flex", flexDirection: "column", overflow: "hidden", boxShadow: "0 20px 60px rgba(0,0,0,.3)", fontFamily: "Inter, 'Segoe UI', system-ui, sans-serif", color: C.text }}
      >
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "16px 24px", borderBottom: `1px solid ${C.line}` }}>
          <Icon d="M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM7 9h10M7 13h6" />
          <div>
            <div style={{ fontSize: 20, fontWeight: 700 }}>Report Card</div>
            {idKey && <div style={{ fontSize: 13, color: C.muted }}>{idKey} : {row[idKey] || "–"}</div>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            style={{ ...box, marginLeft: "auto", width: 40, height: 40, borderRadius: 10, background: C.soft, fontSize: 22, cursor: "pointer" }}
          >
            ×
          </button>
        </div>

        {/* Body (wraps to one column on narrow screens) */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 20, padding: 20, flex: 1, minHeight: 0, overflowY: "auto" }}>
          {/* Scanned sheet */}
          <div style={{ ...box, flex: "1 1 320px", minHeight: 360, background: C.soft, padding: 16, display: "flex" }}>
            {imageUrl && !imgFailed ? (
              <a href={imageUrl} target="_blank" rel="noreferrer" title="Open full size" style={{ flex: 1, minWidth: 0 }}>
                <img
                  src={imageUrl}
                  alt="Scanned OMR sheet"
                  onError={() => setImgFailed(true)}
                  style={{ width: "100%", height: "100%", objectFit: "contain", display: "block" }}
                />
              </a>
            ) : (
              <div style={{ color: C.muted, margin: "auto", textAlign: "center", wordBreak: "break-all" }}>
                {imageUrl ? `The scanned image could not be loaded.\n${imageUrl}` : "No image path in this row. Tick FileName under Extra headers."}
              </div>
            )}
          </div>

          {/* Results */}
          <div style={{ ...box, flex: "1 1 380px", padding: 20, minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
              <Icon d="M3 17l6-6 4 4 8-8M15 7h6v6" />
              <div style={{ fontSize: 18, fontWeight: 600 }}>Exam Results Summary</div>
            </div>
            <div style={{ ...box, borderRadius: 10, display: "flex", flexWrap: "wrap", gap: 12, padding: "12px 16px", marginBottom: 16 }}>
              <Stat label="Total Marks" value={get("TotalMarks")} />
              <Stat label="Correct" value={get("TotalCorrect")} color={C.green} />
              <Stat label="Wrong" value={get("TotalWrong")} color={C.red} />
              {get("Percentage") !== undefined && <Stat label="Percent" value={percent(get("Percentage"))} />}
              {grade !== undefined && <Stat label="Grade" value={grade} />}
            </div>

            {subjects.length > 0 && (
              <div style={{ ...box, borderRadius: 10, overflow: "hidden", marginBottom: 16 }}>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead>
                    <tr style={{ background: C.soft }}>
                      {["Subject", "Correct", "Wrong", "Marks"].map((t) => (
                        <th key={t} style={{ ...cell, fontWeight: 600 }}>{t}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {subjects.map((s) => (
                      <tr key={s.name} style={{ borderTop: `1px solid ${C.line}` }}>
                        {[s.name, s.correct, s.wrong, s.marks].map((v, i) => (
                          <td key={i} style={cell}>{v}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {details.length > 0 && (
              <div style={{ ...box, background: "#f8f9fb", padding: 16 }}>
                <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 12 }}>Details</div>
                {details.map((h) => (
                  <div key={h} style={{ display: "flex", gap: 8, fontSize: 14, padding: "5px 0" }}>
                    <span style={{ color: C.muted, minWidth: 84 }}>{LABELS[h.toLowerCase()] || h} :</span>
                    {detailValue(h)}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ResultReportModal;