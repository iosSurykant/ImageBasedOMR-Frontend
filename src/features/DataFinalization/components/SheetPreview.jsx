import React, { useEffect, useState } from "react";

export const WHOLE_SHEET_KEYS = ["fileName", "template", "createdBy", "scanTime"];

const INK = "#1e293b";
const LINE = "#64748b";
const PAD = 6;
const LETTERS = "ABCDEFGHIJ";
const FALLBACK_SIZE = { w: 1654, h: 2339 };

const spanOf = (items) => {
  const x1 = Math.min(...items.map((b) => b.x));
  const y1 = Math.min(...items.map((b) => b.y));
  const x2 = Math.max(...items.map((b) => b.x + (b.width || 0)));
  const y2 = Math.max(...items.map((b) => b.y + (b.height || 0)));
  return { x: x1 - PAD, y: y1 - PAD, w: x2 - x1 + PAD * 2, h: y2 - y1 + PAD * 2 };
};

export const getQuestionBox = (layout, q) => {  
  const n = q + 1;
  const field = layout?.questionFields?.find((f) => n >= f.from && n <= f.to);
  if (!field) return null;
  const idx = n - field.from;
  const cells = field.bubbles.filter((b) => (field.direction === "col" ? b.col : b.row) === idx);
  return cells.length ? spanOf(cells) : null;
};

export const getFieldBox = (layout, key) => {
  const f = layout?.infoFields?.find((i) => i.key === key);
  return f ? { x: f.x - PAD, y: f.y - PAD, w: f.width + PAD * 2, h: f.height + PAD * 2 } : null;
};

const SheetPreview = ({ sheet, active = null, onSelect }) => {
  const layout = sheet.layout;
  const [image, setImage] = useState({ w: 0, h: 0, failed: false });

  useEffect(() => {
    setImage({ w: 0, h: 0, failed: false });
    if (!sheet.imageUrl) return undefined;
    let alive = true;
    const img = new Image();
    img.onload = () => alive && setImage({ w: img.naturalWidth, h: img.naturalHeight, failed: false });
    img.onerror = () => alive && setImage({ w: 0, h: 0, failed: true });
    img.src = sheet.imageUrl;
    return () => {
      alive = false;
    };
  }, [sheet.imageUrl]);

  const showImage = Boolean(sheet.imageUrl) && !image.failed;
  const size = image.w ? { w: image.w, h: image.h } : layout?.size || FALLBACK_SIZE;

  const activeBox = (() => {
    if (!active) return null;
    if (active.kind === "q") return getQuestionBox(layout, active.q);
    if (WHOLE_SHEET_KEYS.includes(active.key)) return { x: 2, y: 2, w: size.w - 4, h: size.h - 4, whole: true };
    return getFieldBox(layout, active.key);
  })();

  return (
    <svg className="df-sheet-svg" viewBox={`0 0 ${size.w} ${size.h}`} role="img" aria-label={`Scanned sheet ${sheet.fileName}`}>
      {showImage ? (
        <image href={sheet.imageUrl} x="0" y="0" width={size.w} height={size.h} preserveAspectRatio="none" />
      ) : (
        <>
          <rect x="0" y="0" width={size.w} height={size.h} fill="#fff" stroke="#cbd5e1" vectorEffect="non-scaling-stroke" />
          {layout?.infoFields?.map((f) => (
            <g key={f.key}>
              <rect x={f.x} y={f.y} width={f.width} height={f.height} fill="none" stroke={LINE} vectorEffect="non-scaling-stroke" />
              {f.bubbles.map((b, i) => (
                <circle key={i} cx={b.x + b.width / 2} cy={b.y + b.height / 2} r={b.width / 2} fill="none" stroke={LINE} vectorEffect="non-scaling-stroke" />
              ))}
            </g>
          ))}
          {layout?.questionFields?.map((f) =>
            f.bubbles.map((b, i) => {
              const n = f.from + (f.direction === "col" ? b.col : b.row);
              const letter = LETTERS[f.direction === "col" ? b.row : b.col];
              const value = sheet.answers[n - 1]?.value || "";
              const on = /^[A-J]+$/.test(value) && value.includes(letter);
              return (
                <g key={`${f.name}-${i}`}>
                  <circle cx={b.x + b.width / 2} cy={b.y + b.height / 2} r={b.width / 2} fill={on ? INK : "none"} stroke={LINE} vectorEffect="non-scaling-stroke" />
                  {!on && (
                    <text x={b.x + b.width / 2} y={b.y + b.height / 2 + b.width * 0.17} fontSize={b.width * 0.5} textAnchor="middle" fill={LINE}>
                      {letter}
                    </text>
                  )}
                </g>
              );
            }),
          )}
        </>
      )}

      {sheet.answers.map((a, q) => {
        const box = a.issue ? getQuestionBox(layout, q) : null;
        return box ? (
          <rect key={`issue-${q}`} x={box.x} y={box.y} width={box.w} height={box.h} fill="#fef3c7" fillOpacity={showImage ? 0.45 : 1} />
        ) : null;
      })}

      {activeBox && (
        <rect
          className="df-sheet-active"
          x={activeBox.x}
          y={activeBox.y}
          width={activeBox.w}
          height={activeBox.h}
          rx="6"
          fill={activeBox.whole ? "none" : "rgba(37, 99, 235, 0.14)"}
          stroke="#2563eb"
          strokeWidth={activeBox.whole ? 3 : 2}
          vectorEffect="non-scaling-stroke"
        />
      )}

      {onSelect &&
        sheet.answers.map((_, q) => {
          const box = getQuestionBox(layout, q);
          return box ? (
            <rect
              key={`hit-${q}`}
              className="df-sheet-hit"
              x={box.x}
              y={box.y}
              width={box.w}
              height={box.h}
              fill="transparent"
              style={{ cursor: "pointer" }}
              onClick={() => onSelect({ kind: "q", q })}
            >
              <title>{`Question ${q + 1}`}</title>
            </rect>
          ) : null;
        })}

      {onSelect &&
        layout?.infoFields?.map((f) => {
          const box = getFieldBox(layout, f.key);
          return box ? (
            <rect
              key={`field-${f.key}`}
              className="df-sheet-hit df-sheet-hit--area"
              x={box.x}
              y={box.y}
              width={box.w}
              height={box.h}
              fill="transparent"
              style={{ cursor: "pointer" }}
              onClick={() => onSelect({ kind: "field", key: f.key })}
            >
              <title>{f.name}</title>
            </rect>
          ) : null;
        })}
    </svg>
  );
};

export default SheetPreview;  