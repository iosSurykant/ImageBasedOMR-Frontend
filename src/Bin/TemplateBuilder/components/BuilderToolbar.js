import React, { useEffect, useRef, useState } from "react";
import { FiArrowLeft, FiCheck, FiChevronDown, FiDownload, FiEdit2, FiGrid, FiMinus, FiPlus } from "react-icons/fi";
import { C, S } from "../builderStyles";

const zoomBtn = { width: 34, height: 34, display: "inline-flex", alignItems: "center", justifyContent: "center", background: "none", border: "none", color: C.text, cursor: "pointer", padding: 0 };

// the formats offered in the Download menu (keys match EXPORT_FORMATS in exportPagePng.js)
const DOWNLOAD_OPTIONS = [
  { key: "png", label: "PNG image", hint: "Best quality" },
  { key: "jpeg", label: "JPEG image", hint: "Smaller file" },
  { key: "pdf", label: "PDF document", hint: "Print-ready, one page" },
];

/** On / off switch with the label on the right ("Preview Mode"). */
const Switch = ({ checked, onChange, label }) => (
  <label style={{ display: "inline-flex", alignItems: "center", gap: 8, margin: 0, cursor: "pointer", fontSize: 13, color: C.muted, whiteSpace: "nowrap" }}>
    <input type="checkbox" role="switch" checked={checked} onChange={onChange} style={{ position: "absolute", opacity: 0, width: 0, height: 0 }} />
    <span aria-hidden="true" style={{ position: "relative", width: 40, height: 22, borderRadius: 11, backgroundColor: checked ? C.primary : "#d9dee8", transition: "background-color .15s", flexShrink: 0 }}>
      <span style={{ position: "absolute", top: 2, left: checked ? 20 : 2, width: 18, height: 18, borderRadius: "50%", backgroundColor: "#fff", boxShadow: "0 1px 3px rgba(0,0,0,.25)", transition: "left .15s" }} />
    </span>
    {label}
  </label>
);

/** "Download" button that opens a small menu: PNG, JPEG or PDF. */
const DownloadMenu = ({ downloading, onDownload }) => {
  const [open, setOpen] = useState(false);
  const wrap = useRef(null);

  // close on outside click or Escape
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (wrap.current && !wrap.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const pick = (key) => {
    setOpen(false);
    onDownload(key);
  };

  return (
    <div ref={wrap} style={{ position: "relative" }}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        disabled={downloading}
        onClick={() => setOpen((o) => !o)}
        title="Download this page at real paper size (300 DPI)"
        style={{ ...S.btnGhost, height: 46, padding: "0 16px", fontSize: 14, display: "inline-flex", alignItems: "center", gap: 8, opacity: downloading ? 0.7 : 1, cursor: downloading ? "wait" : "pointer" }}
      >
        <FiDownload size={16} /> {downloading ? "Preparing..." : "Download"}
        {!downloading && <FiChevronDown size={14} />}
      </button>

      {open && (
        <div
          role="menu"
          style={{ position: "absolute", right: 0, top: "calc(100% + 6px)", minWidth: 200, zIndex: 30, backgroundColor: "#fff", border: `1px solid ${C.border}`, borderRadius: 8, padding: "4px 0", boxShadow: "0 8px 24px rgba(15,23,42,0.12)" }}
        >
          {DOWNLOAD_OPTIONS.map((o) => (
            <button
              key={o.key}
              type="button"
              role="menuitem"
              onClick={() => pick(o.key)}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#f4f6fa")}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
              style={{ width: "100%", display: "block", textAlign: "left", background: "transparent", border: "none", padding: "9px 14px", cursor: "pointer" }}
            >
              <div style={{ fontSize: 14, fontWeight: 500, color: C.text }}>{o.label}</div>
              <div style={{ fontSize: 11, color: C.muted }}>{o.hint}</div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

/** Top bar: back arrow, template name, saved tag, zoom, Fit Page, Grid, Preview Mode, Download and Save. */
const BuilderToolbar = ({
  name, onNameChange, onBack,
  showGrid, onToggleGrid,
  zoom, onZoomIn, onZoomOut, onFit,
  previewMode, onTogglePreview,
  dirty, isNew, saving, onSave,
  downloading, onDownload, // onDownload(format) with "png" | "jpeg" | "pdf"
}) => {
  const nameInput = useRef(null);

  return (
    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 14, marginBottom: 14 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14, minWidth: 0, flexWrap: "wrap" }}>
        <button type="button" aria-label="Back to templates" title="Back to templates" onClick={onBack} style={{ background: "none", border: "none", padding: 4, color: C.text, cursor: "pointer", display: "inline-flex" }}>
          <FiArrowLeft size={20} />
        </button>

        <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
          <label htmlFor="tb-template-name" className="sr-only">Template name</label>
          <input
            id="tb-template-name"
            ref={nameInput}
            value={name}
            maxLength={80}
            placeholder="Template name"
            onChange={(e) => onNameChange(e.target.value)}
            style={{ width: `${Math.min(34, Math.max(14, name.length + 2))}ch`, maxWidth: "100%", border: "none", outline: "none", background: "transparent", fontSize: 15, fontWeight: 600, color: C.text, padding: 0 }}
          />
          <button type="button" aria-label="Edit template name" onClick={() => nameInput.current && nameInput.current.focus()} style={{ background: "none", border: "none", padding: 2, color: C.faint, cursor: "pointer", display: "inline-flex" }}>
            <FiEdit2 size={15} />
          </button>
        </div>

        {dirty ? (
          <span style={{ fontSize: 10, color: "#b45309", backgroundColor: "#fef3c7", borderRadius: 3, padding: "2px 8px" }}>Unsaved changes</span>
        ) : (
          !isNew && (
            <span style={{ fontSize: 10, color: C.ok, backgroundColor: C.okBg, borderRadius: 3, padding: "2px 8px", display: "inline-flex", alignItems: "center", gap: 3 }}>
              <FiCheck size={10} /> Saved
            </span>
          )
        )}
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", border: `1px solid ${C.border}`, borderRadius: 4, backgroundColor: "#fff" }}>
          <button type="button" aria-label="Zoom out" style={zoomBtn} onClick={onZoomOut}><FiMinus size={14} /></button>
          <span aria-live="polite" style={{ minWidth: 52, height: 34, display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 13, color: C.text, backgroundColor: "#f4f6fa", borderLeft: `1px solid ${C.border}`, borderRight: `1px solid ${C.border}` }}>
            {Math.round(zoom * 100)}%
          </span>
          <button type="button" aria-label="Zoom in" style={zoomBtn} onClick={onZoomIn}><FiPlus size={14} /></button>
        </div>

        <button type="button" onClick={onFit} style={{ ...S.btnGhost, height: 36, fontSize: 13, color: C.muted, padding: "0 12px", borderRadius: 4 }}>
          Fit Page
        </button>

        <button type="button" aria-pressed={showGrid} onClick={onToggleGrid} style={{ background: "none", border: "none", display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, color: showGrid ? C.primary : C.muted, cursor: "pointer", padding: 0 }}>
          <FiGrid size={14} /> Grid
        </button>

        <Switch checked={previewMode} onChange={onTogglePreview} label="Preview Mode" />

        <DownloadMenu downloading={downloading} onDownload={onDownload} />

        <button
          type="button"
          onClick={onSave}
          disabled={saving}
          style={{ ...S.btnPrimary, height: 46, padding: "0 24px", fontSize: 15, fontWeight: 600, opacity: saving ? 0.7 : 1, cursor: saving ? "wait" : "pointer" }}
        >
          {saving ? "Saving..." : "Save Template"}
        </button>
      </div>
    </div>
  );
};

export default BuilderToolbar;