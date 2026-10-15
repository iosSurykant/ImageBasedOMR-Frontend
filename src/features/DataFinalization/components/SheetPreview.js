import React, { useEffect, useState } from "react";

export const VIEW_W = 420;
export const VIEW_H = 594;
const INK = "#1e293b";
const LINE = "#64748b";
export const LAYOUT = {
  perBlock: 5,
  perCol: 20,
  colX0: 38,
  colStep: 76,
  rowY0: 270,
  rowStep: 8.95,
  blockStep: 63.8,
  boxW: 52,
  boxH: 8.5,
};

const ROW_W = LAYOUT.boxW;
export const getQuestionSpot = (q) => {
  const col = Math.floor(q / LAYOUT.perCol);
  const inCol = q % LAYOUT.perCol;
  const block = Math.floor(inCol / LAYOUT.perBlock);
  const row = inCol % LAYOUT.perBlock;
  return {
    x: LAYOUT.colX0 + col * LAYOUT.colStep,
    y: LAYOUT.rowY0 + block * LAYOUT.blockStep + row * LAYOUT.rowStep,
  };
};
// Regions of the top part of the sheet (measured on the IOCL sheet, adjust if needed)
export const REGIONS = {
  template: { x: 100, y: 14, w: 220, h: 70, label: "Template" },
  rollNumber: { x: 32, y: 94, w: 78, h: 132, label: "Roll Number" },
  paperCode: { x: 112, y: 94, w: 40, h: 132, label: "Paper Code" },
};
const WHOLE_SHEET = { x: 2, y: 2, w: VIEW_W - 4, h: VIEW_H - 4 };
const WHOLE_SHEET_FIELDS = ["fileName", "createdBy", "scanTime"];
const regionFor = (key) => (WHOLE_SHEET_FIELDS.includes(key) ? WHOLE_SHEET : REGIONS[key]);
export const getTargetCenter = (target) => {
  if (!target) return null;
  if (target.kind === "q") {
    const { x, y } = getQuestionSpot(target.q);
    return { x: x + ROW_W / 2, y };
  }
  const r = regionFor(target.key);
  return r ? { x: r.x + r.w / 2, y: r.y + r.h / 2 } : null;
};
const SheetPreview = ({ sheet, active = null, onSelect }) => {
  // real scanned image (from backend). If it is missing or fails to load, the drawn sheet is shown instead.
  const [imgFailed, setImgFailed] = useState(false);
  useEffect(() => {
    setImgFailed(false);
  }, [sheet.imageUrl]);
  const showImage = Boolean(sheet.imageUrl) && !imgFailed;
  const answers = sheet.answers;
  const rowH = LAYOUT.boxH;
  const digits = String(sheet.rollNumber || "").padEnd(8, " ").slice(0, 8).split("");
  const paper = String(sheet.paperCode || "").padEnd(5, " ").slice(0, 5).split("");
  const fieldRegion = active && active.kind === "field" ? regionFor(active.key) : null;
  let bx = 300;
  const bars = Array.from({ length: 26 }, (_, i) => {
    const w = 1 + ((i * 7) % 3);
    const el = <rect key={i} x={bx} y={18} width={w} height={34} fill={INK} />;
    bx += w + 1.4;
    return el;
  });
  const grid = (cols, x0, filled) =>
    Array.from({ length: cols }, (_, c) => (
      <g key={c}>
        <rect x={x0 + c * 12 - 5} y={86} width={10} height={10} fill="none" stroke={LINE} strokeWidth="0.7" />
        {Array.from({ length: 10 }, (_, r) => (
          <g key={r}>
            <circle cx={x0 + c * 12} cy={108 + r * 11} r={3.8} fill={filled && filled[c] === String(r) ? INK : "none"} stroke={LINE} strokeWidth="0.6" />
            {!(filled && filled[c] === String(r)) && (
              <text x={x0 + c * 12} y={109.6 + r * 11} fontSize="4.4" textAnchor="middle" fill={LINE}>{r}</text>
            )}
          </g>
        ))}
      </g>
    ));
  return (
    <svg className="df-sheet-svg" viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} role="img" aria-label={`Scanned sheet ${sheet.fileName}`}>
      {showImage ? (
        <image
          href={sheet.imageUrl}
          x="0"
          y="0"
          width={VIEW_W}
          height={VIEW_H}
          preserveAspectRatio="none"
          onError={() => setImgFailed(true)}
        />
      ) : (
        <>
          <rect x="0.5" y="0.5" width={VIEW_W - 1} height={VIEW_H - 1} fill="#fff" stroke="#cbd5e1" />
          <rect x="10" y="10" width="8" height="8" fill={INK} />
          <rect x={VIEW_W - 18} y="10" width="8" height="8" fill={INK} />
          <rect x="10" y={VIEW_H - 18} width="8" height="8" fill={INK} />
          <rect x={VIEW_W - 18} y={VIEW_H - 18} width="8" height="8" fill={INK} />

          <text x="150" y="34" fontSize="13" fontWeight="700" textAnchor="middle" fill="#1b2a6b">{sheet.template || "OMR Sheet"}</text>
          <text x="150" y="48" fontSize="7" textAnchor="middle" fill={LINE}>{sheet.fileName}</text>
          {bars}
          <text x="345" y="64" fontSize="6" textAnchor="middle" fill={LINE}>{sheet.rollNumber}</text>

          <text x="40" y="80" fontSize="6.5" fontWeight="700" fill={INK}>ROLL NUMBER</text>
          {grid(8, 44, digits)}
          <text x="188" y="80" fontSize="6.5" fontWeight="700" fill={INK}>PAPER CODE</text>
          {grid(5, 192, paper)}
          <rect x="276" y="84" width="124" height="118" fill="none" stroke={LINE} strokeWidth="0.7" />
          <text x="338" y="146" fontSize="7" textAnchor="middle" fill={LINE}>Candidate details</text>
        </>
      )}
      {answers.map((a, q) => {
        const { x: x0, y } = getQuestionSpot(q);
        const picked = active && active.kind === "q" && active.q === q;
        const letters = /^[A-D]+$/.test(a.value) ? a.value : "";
        return (
          <g key={q}>
            {a.issue && (
              <rect x={x0 - 4} y={y - rowH / 2} width={ROW_W} height={rowH} fill="#fef3c7" fillOpacity={showImage ? 0.45 : 1} />
            )}
            {picked && (
              <rect
                className="df-sheet-active"
                x={x0 - 5}
                y={y - rowH / 2 - 1}
                width={ROW_W + 2}
                height={rowH + 2}
                rx="2"
                fill="rgba(37, 99, 235, 0.14)"
                stroke="#2563eb"
                strokeWidth="1.3"
              />
            )}
            {!showImage && (
              <>
                <text x={x0} y={y + 2} fontSize="5" fontWeight={picked ? 700 : 400} fill={INK}>{String(q + 1).padStart(2, "0")}.</text>
                {[0, 1, 2, 3].map((i) => {
                  const on = letters.includes("ABCD"[i]);
                  return (
                    <g key={i}>
                      <circle cx={x0 + 18 + i * 10} cy={y} r="3.6" fill={on ? INK : "none"} stroke={LINE} strokeWidth="0.6" />
                      {!on && <text x={x0 + 18 + i * 10} y={y + 1.3} fontSize="3.6" textAnchor="middle" fill={LINE}>{"ABCD"[i]}</text>}
                    </g>
                  );
                })}
              </>
            )}
            {onSelect && (
              <rect
                className="df-sheet-hit"
                x={x0 - 5}
                y={y - rowH / 2 - 1}
                width={ROW_W + 2}
                height={rowH + 2}
                fill="transparent"
                style={{ cursor: "pointer" }}
                onClick={() => onSelect({ kind: "q", q })}
              >
                <title>{`Question ${q + 1}`}</title>
              </rect>
            )}
          </g>
        );
      })}
      {fieldRegion && (
        <rect
          className="df-sheet-active"
          x={fieldRegion.x}
          y={fieldRegion.y}
          width={fieldRegion.w}
          height={fieldRegion.h}
          rx="3"
          fill={fieldRegion === WHOLE_SHEET ? "none" : "rgba(37, 99, 235, 0.12)"}
          stroke="#2563eb"
          strokeWidth={fieldRegion === WHOLE_SHEET ? 3 : 1.4}
        />
      )}
      {onSelect &&
        Object.entries(REGIONS).map(([key, r]) => (
          <rect
            key={key}
            className="df-sheet-hit df-sheet-hit--area"
            x={r.x}
            y={r.y}
            width={r.w}
            height={r.h}
            fill="transparent"
            style={{ cursor: "pointer" }}
            onClick={() => onSelect({ kind: "field", key })}
          >
            <title>{r.label}</title>
          </rect>
        ))}
    </svg>
  );
};
export default SheetPreview;