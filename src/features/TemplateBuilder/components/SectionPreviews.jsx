import React from "react";
import { OPTION_LETTERS, DEFAULT_HEADER_FIELDS, normalizeExamFields, getOmrTotal, getSignatures, getExamColumns, getCustomOptions, customInnerWidth } from "../builderConfig";
import { C } from "../builderStyles";
import { getBubbleDiameter, getBubbleGap, getLabelFont, getNumberWidth } from "../bubbleSizing";

const INK = "#111827";
const Barcode = ({ image }) => (
  <div style={{ textAlign: "center", flexShrink: 0 }}>
    {image ? (
      <img src={image} alt="Barcode" style={{ width: 72, height: 30, objectFit: "contain" }} />
    ) : (
      <div style={{ width: 66, height: 30, background: `repeating-linear-gradient(90deg, ${C.navy} 0 1.6px, #fff 1.6px 3.2px, ${C.navy} 3.2px 5.5px, #fff 5.5px 7px)` }} />
    )}
  </div>
);

export const HeaderPreview = ({ config }) => {
  if (config.style === "style2") {
    const fields = (config.fields || DEFAULT_HEADER_FIELDS).filter((f) => f.enabled);
    return (
      <div style={{ display: "flex", alignItems: "center", gap: 20, height: "100%", padding: "8px 18px" }}>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8, minWidth: 0 }}>
          {fields.map((f) => (
            <div key={f.id} style={{ display: "flex", alignItems: "flex-end", gap: 12, fontSize: 11.5, color: "#475569", lineHeight: 1 }}>
              <span style={{ width: 92, flexShrink: 0 }}>{f.label || "Field"}</span>
              <span style={{ flex: 1, maxWidth: 190, borderBottom: `1.2px solid ${C.primary}`, height: 1 }} />
            </div>
          ))}
        </div>
        <Barcode image={config.barcodeImage} />
      </div>
    );
  }

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14, height: "100%", padding: "8px 18px" }}>
      <div style={{ width: 56, height: 56, borderRadius: "50%", border: `1px solid ${C.border}`, backgroundColor: "#fff", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", flexShrink: 0 }}>
        {config.logo ? (
          <img src={config.logo} alt="Logo" style={{ width: "100%", height: "100%", objectFit: "contain" }} />
        ) : (
          <span style={{ fontSize: 10, fontWeight: 700, color: C.primary }}>LOGO</span>
        )}
      </div>
      <div style={{ flex: 1, textAlign: "center", minWidth: 0 }}>
        <div style={{ fontSize: 19, fontWeight: 700, color: C.navy, lineHeight: 1.2 }}>{config.title || "Institute Name / Title"}</div>
        <div style={{ fontSize: 13, color: "#475569", marginTop: 3 }}>{config.subtitle || "Exam name"}</div>
        <div style={{ fontSize: 10.5, color: C.muted, marginTop: 2 }}>{config.examTitle || "Session Year"}</div>
      </div>
      <Barcode image={config.barcodeImage} />
    </div>
  );
};

const CELL = 11;
const COL_P = 15;
const ROW_P = 12.5;
const CY = 4.75;

const Bubble = ({ ch, size }) => (
  <span style={{ width: size, height: size, border: "0.8px solid #374151", borderRadius: "50%", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: Math.min(6, size * 0.65), lineHeight: 1, color: "#374151", backgroundColor: "#fff", boxSizing: "border-box" }}>
    {ch}
  </span>
);

const CustomField = ({ field, bubbleSize }) => {
  const options = getCustomOptions(field);
  return (
    <div style={{ border: `1.2px solid ${INK}`, borderRadius: 3, backgroundColor: "#fff", padding: "4px 6px 6px", justifySelf: "center", maxWidth: "100%", overflow: "hidden" }}>
      <div style={{ fontSize: 8.5, fontWeight: 600, color: INK, borderBottom: "0.6px solid #9ca3af", paddingBottom: 2, marginBottom: 6, whiteSpace: "nowrap" }}>{field.label}</div>
      <div style={{ width: customInnerWidth(options) }}>
        {options.map((o, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 4, height: ROW_P }}>
            <span style={{ width: CELL, display: "inline-flex", justifyContent: "center", flexShrink: 0 }}>
              <Bubble ch="" size={bubbleSize} />
            </span>
            <span style={{ fontSize: 8, color: INK, lineHeight: 1, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "clip" }}>{o}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

const GridField = ({ field, bubbleSize }) => {
  if (field.type === "custom") return <CustomField field={field} bubbleSize={bubbleSize} />;
  const isDate = field.type === "date";
  const cols = isDate ? 8 : field.cols;
  const rows = Math.min(isDate ? 10 : field.rows, 12);
  const marginAfter = (c) => (c < cols - 1 ? COL_P - CELL + (isDate && (c === 1 || c === 3) ? 6 : 0) : 0);
  const topPad = Math.max(0, CY - bubbleSize / 2);

  return (
    <div style={{ border: `1.2px solid ${INK}`, borderRadius: 3, backgroundColor: "#fff", padding: "4px 6px 6px", justifySelf: "center", maxWidth: "100%", overflow: "hidden" }}>
      <div style={{ fontSize: 8.5, fontWeight: 600, color: INK, borderBottom: "0.6px solid #9ca3af", paddingBottom: 2, marginBottom: 4, whiteSpace: "nowrap" }}>{field.label}</div>
      <div style={{ display: "flex", marginBottom: 4 }}>
        {Array.from({ length: cols }, (_, c) => (
          <span key={c} style={{ width: CELL, height: CELL, border: `1px solid ${INK}`, boxSizing: "border-box", flexShrink: 0, marginRight: marginAfter(c) }} />
        ))}
      </div>
      {Array.from({ length: rows }, (_, r) => (
        <div key={r} style={{ display: "flex", height: ROW_P }}>
          {Array.from({ length: cols }, (__, c) => (
            <span key={c} style={{ width: CELL, flexShrink: 0, display: "inline-flex", justifyContent: "center", alignItems: "flex-start", paddingTop: topPad, boxSizing: "border-box", marginRight: marginAfter(c) }}>
              <Bubble ch={r % 10} size={bubbleSize} />
            </span>
          ))}
        </div>
      ))}
    </div>
  );
};

export const ExamInfoPreview = ({ config, sheetScale = 1 }) => {
  const fields = normalizeExamFields(config.fields);
  const bubbleSize = getBubbleDiameter(sheetScale) / sheetScale;
  return (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${getExamColumns(config)}, 1fr)`, gap: 12, padding: "6px 18px", height: "100%", alignContent: "start", overflow: "hidden" }}>
      {fields.map((f) => (
        <GridField key={f.id} field={f} bubbleSize={bubbleSize} />
      ))}
      {fields.length === 0 && <div style={{ fontSize: 12, color: C.muted }}>No fields added</div>}
    </div>
  );
};

const PREVIEW_LIMIT = 300;

export const OmrGridPreview = ({ config, sheetScale = 1 }) => {
  const k = sheetScale;
  const total = Math.min(getOmrTotal(config), PREVIEW_LIMIT);
  const columns = Math.max(1, Math.min(config.columns || 6, total));
  const perColumn = Math.max(1, Math.ceil(total / columns));
  const letters = OPTION_LETTERS.slice(0, config.options || 4);
  const start = config.startQuestion || 1;
  const radius = config.bubbleShape === "square" ? 2 : "50%";

  const bubble = getBubbleDiameter(k);
  const gap = getBubbleGap(k);
  const rowH = bubble + 4 * k;
  const numFont = getLabelFont(bubble);
  const digits = Math.max(2, String(start + total - 1).length);
  const numW = getNumberWidth(k, digits, numFont);

  return (
    <div style={{ height: "100%", position: "relative", overflow: "hidden" }}>
      <div style={{ position: "absolute", top: 0, left: 0, width: `${k * 100}%`, height: `${k * 100}%`, transform: `scale(${1 / k})`, transformOrigin: "top left", display: "flex", flexDirection: "column", padding: `${2 * k}px ${18 * k}px ${8 * k}px`, boxSizing: "border-box" }}>
        <div style={{ fontSize: 10.5 * k, fontWeight: 600, color: INK, marginBottom: 4 * k }}>{config.title || "Question"}</div>
        <div style={{ flex: 1, minHeight: 0, border: `1.2px solid ${INK}`, padding: `${6 * k}px`, display: "grid", gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, columnGap: 8 * k, overflow: "hidden", backgroundColor: "#fff" }}>
          {Array.from({ length: columns }, (_, col) => (
            <div key={col} style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", minWidth: 0 }}>
              {Array.from({ length: perColumn }, (__, row) => {
                const q = col * perColumn + row;
                return (
                  <div key={row} style={{ display: "flex", alignItems: "center", width: "max-content", margin: "0 auto", gap, height: rowH, visibility: q < total ? "visible" : "hidden" }}>
                    <span style={{ width: numW, textAlign: "right", fontSize: numFont, fontWeight: 600, color: INK, flexShrink: 0, lineHeight: 1 }}>
                      {String(start + q).padStart(2, "0")}.
                    </span>
                    {letters.map((l) => (
                      <span key={l} style={{ width: bubble, height: bubble, border: "0.8px solid #374151", borderRadius: radius, display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: numFont, lineHeight: 1, color: "#374151", flexShrink: 0, boxSizing: "border-box" }}>
                        {l}
                      </span>
                    ))}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const FooterPreview = ({ config }) => {
  const sigs = getSignatures(config);
  const kind = config.signatureStyle || "box";

  return (
    <div style={{ height: "100%", display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 20, padding: "6px 20px" }}>
      {sigs.map((label, i) => {
        if (kind === "box") {
          return (
            <div key={i} style={{ flex: "0 1 200px", height: "82%", border: "1.2px solid #6b1d1d", backgroundColor: "#fff", display: "flex", alignItems: "flex-end", justifyContent: "center", paddingBottom: 4, fontSize: 10, color: INK, textAlign: "center" }}>
              {label}
            </div>
          );
        }
        return (
          <div
            key={i}
            style={{
              flex: "0 1 200px",
              textAlign: "center",
              fontSize: 10,
              color: INK,
              borderBottom: kind === "line" ? `1.2px solid ${INK}` : "none",
              borderTop: kind === "upper" ? `1.2px solid ${INK}` : "none",
              padding: kind === "line" ? "0 0 3px" : "3px 0 0",
              marginBottom: 8,
            }}
          >
            {label}
          </div>
        );
      })}
    </div>
  );
};