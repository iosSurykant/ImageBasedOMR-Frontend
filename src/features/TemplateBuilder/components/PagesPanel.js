import React, { useState } from "react";
import { FiChevronDown, FiPlus, FiTrash2 } from "react-icons/fi";
import { PAGE_SIZES } from "../builderConfig";
import { C } from "../builderStyles";

const HIDE_SCROLLBAR = `
  .tb-size-list { scrollbar-width: none; }
  .tb-size-list::-webkit-scrollbar { display: none; }
`;

/**
 * "Pages" dropdown floating on the top-left of the canvas (Figma):
 * a list of paper-size cards, the active one is outlined in blue.
 */
export const PagesPanel = ({ pageSize, onSizeChange }) => {
  const [open, setOpen] = useState(true);

  return (
    <div className="tb-pages" style={{ position: "absolute", top: 0, left: 0, zIndex: 5, width: 112, backgroundColor: "#fff", boxShadow: "0 8px 24px rgba(15, 23, 42, 0.12)", borderBottomRightRadius: 6 }}>
      <style>{HIDE_SCROLLBAR}</style>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        style={{ width: "100%", height: 46, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 14px", background: "none", border: "none", borderBottom: open ? `1px solid ${C.panelLine}` : "none", fontSize: 16, fontWeight: 500, color: C.text, cursor: "pointer" }}
      >
        Pages
        <FiChevronDown size={16} style={{ transform: open ? "none" : "rotate(-90deg)", transition: "transform .15s" }} />
      </button>

      {open && (
        <div role="radiogroup" aria-label="Page size" className="tb-size-list" style={{ maxHeight: 440, overflowY: "auto", padding: "10px 14px", display: "flex", flexDirection: "column", gap: 10 }}>
          {PAGE_SIZES.map((s) => {
            const on = s.value === pageSize;
            return (
              <button
                key={s.value}
                type="button"
                role="radio"
                aria-checked={on}
                aria-label={`${s.label} (${s.mm} mm)`}
                onClick={() => onSizeChange(s.value)}
                style={{ width: "100%", aspectRatio: "82 / 116", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, fontWeight: 700, color: on ? C.primary : "#4b5563", backgroundColor: "#fff", borderRadius: 6, cursor: "pointer", border: `1px solid ${on ? C.primary : "#e5e7eb"}`, boxShadow: on ? "0 0 0 2px rgba(37, 99, 235, .12)" : "0 1px 3px rgba(15, 23, 42, .06)" }}
              >
                {s.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

/** Small bar under the canvas for templates that have more than one page. */
export const PageSwitcher = ({ pages, activePageId, onSelect, onAdd, onRemove }) => (
  <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: 8, padding: "8px 12px", borderTop: `1px solid ${C.panelLine}`, backgroundColor: "#fff" }}>
    <span style={{ fontSize: 12, color: C.muted, marginRight: 4 }}>Sheet</span>
    {pages.map((p, i) => {
      const on = p.id === activePageId;
      return (
        <button
          key={p.id}
          type="button"
          aria-label={`Sheet ${i + 1}`}
          aria-current={on}
          onClick={() => onSelect(p.id)}
          style={{ width: 28, height: 28, borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: "pointer", border: `1px solid ${on ? C.primary : C.border}`, backgroundColor: on ? "#eaf1ff" : "#fff", color: on ? C.primary : C.muted }}
        >
          {i + 1}
        </button>
      );
    })}
    <button type="button" onClick={onAdd} style={{ display: "inline-flex", alignItems: "center", gap: 4, height: 28, padding: "0 10px", fontSize: 12, fontWeight: 500, color: C.primary, backgroundColor: "#fff", border: `1px solid ${C.primary}`, borderRadius: 6, cursor: "pointer" }}>
      <FiPlus size={13} /> Add sheet
    </button>
    {pages.length > 1 && (
      <button type="button" aria-label="Delete this sheet" title="Delete this sheet" onClick={() => onRemove(activePageId)} style={{ width: 28, height: 28, display: "inline-flex", alignItems: "center", justifyContent: "center", borderRadius: 6, border: "1px solid #f5c2c7", backgroundColor: "#fff", color: C.danger, cursor: "pointer", padding: 0 }}>
        <FiTrash2 size={13} />
      </button>
    )}
  </div>
);

export default PagesPanel;