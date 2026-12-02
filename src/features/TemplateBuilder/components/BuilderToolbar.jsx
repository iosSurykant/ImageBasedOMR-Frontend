import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FiArrowLeft, FiCheck, FiChevronDown, FiDownload, FiEdit2, FiGrid, FiMinus, FiPlus, FiImage, FiFileText, FiSave, FiMaximize } from "react-icons/fi";

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";
const ghostBtn = `inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 ${focusRing}`;
const zoomBtn = `inline-flex size-9 cursor-pointer items-center justify-center rounded-lg bg-transparent p-0 text-slate-600 transition hover:bg-blue-50 hover:text-blue-600 ${focusRing}`;

// the formats offered in the Download menu (keys match EXPORT_FORMATS in exportPagePng.js)
const DOWNLOAD_OPTIONS = [
  { key: "png", label: "PNG image", hint: "Best quality", icon: FiImage },
  { key: "jpeg", label: "JPEG image", hint: "Smaller file", icon: FiImage },
  { key: "pdf", label: "PDF document", hint: "Print-ready, one page", icon: FiFileText },
];

/** On / off switch with the label on the right ("Preview Mode"). */
const Switch = ({ checked, onChange, label }) => (
  <label className="m-0 inline-flex cursor-pointer items-center gap-2 whitespace-nowrap text-[13px] font-medium text-slate-600">
    <input type="checkbox" role="switch" checked={checked} onChange={onChange} className="peer sr-only" />
    <span
      aria-hidden="true"
      className="relative h-[22px] w-10 shrink-0 rounded-full bg-slate-300 transition-colors peer-checked:bg-blue-600 peer-focus-visible:ring-2 peer-focus-visible:ring-blue-600/40 peer-checked:[&>span]:left-[20px]"
    >
      <span className="absolute left-[2px] top-[2px] size-[18px] rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.25)] transition-[left]" />
    </span>
    {label}
  </label>
);

/**
 * "Download" button that opens a small menu: PNG, JPEG or PDF.
 * iconOnly = square icon button (Template List rows). The menu is drawn on document.body with
 * fixed position, so a table or card with overflow:hidden can never cut it off.
 */
export const DownloadMenu = ({ downloading, onDownload, iconOnly = false, label = "Download" }) => {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, right: 0, up: false });
  const btn = useRef(null);
  const menu = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (btn.current?.contains(e.target) || menu.current?.contains(e.target)) return;
      setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    const close = () => setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", close);
    window.addEventListener("scroll", close, true);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", close);
      window.removeEventListener("scroll", close, true);
    };
  }, [open]);

  const toggle = () => {
    if (!open && btn.current) {
      const r = btn.current.getBoundingClientRect();
      const up = r.bottom + 200 > window.innerHeight && r.top > 200; // not enough room below: open upwards
      setPos({ right: window.innerWidth - r.right, top: up ? r.top - 8 : r.bottom + 8, up });
    }
    setOpen((o) => !o);
  };

  const pick = (key) => {
    setOpen(false);
    onDownload(key);
  };

  return (
    <div className="relative">
      <button
        ref={btn}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={iconOnly ? "Download template" : undefined}
        disabled={downloading}
        onClick={toggle}
        title="Download at real paper size (300 DPI)"
        className={
          iconOnly
            ? `grid h-9 w-9 cursor-pointer place-items-center rounded-lg bg-slate-100 text-slate-600 transition hover:bg-blue-50 hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-60 ${focusRing}`
            : ghostBtn
        }
      >
        {downloading ? (
          <span className="size-4 animate-spin rounded-full border-2 border-blue-200 border-t-blue-600 motion-reduce:animate-none" />
        ) : (
          <FiDownload size={iconOnly ? 15 : 16} />
        )}
        {!iconOnly && (downloading ? "Preparing..." : label)}
        {!iconOnly && !downloading && <FiChevronDown size={14} className={`transition-transform ${open ? "rotate-180" : ""}`} />}
      </button>

      {open &&
        createPortal(
          <div
            ref={menu}
            role="menu"
            style={{ position: "fixed", right: pos.right, top: pos.top, transform: pos.up ? "translateY(-100%)" : "none" }}
            className="z-[1000] min-w-[220px] overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-[0_16px_40px_-12px_rgba(15,23,42,0.25)]"
          >
            {DOWNLOAD_OPTIONS.map((o) => (
              <button key={o.key} type="button" role="menuitem" onClick={() => pick(o.key)} className="flex w-full cursor-pointer items-center gap-3 rounded-xl bg-transparent px-3 py-2.5 text-left transition hover:bg-blue-50">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-blue-50 text-blue-600"><o.icon size={16} /></span>
                <span>
                  <span className="block text-sm font-semibold text-slate-800">{o.label}</span>
                  <span className="block text-[11px] text-slate-500">{o.hint}</span>
                </span>
              </button>
            ))}
          </div>,
          document.body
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
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
      <div className="flex min-w-0 flex-wrap items-center gap-3">
        <button
          type="button"
          aria-label="Back to templates"
          title="Back to templates"
          onClick={onBack}
          className={`grid size-11 cursor-pointer place-items-center rounded-xl bg-slate-100 text-slate-600 transition hover:bg-blue-50 hover:text-blue-600 ${focusRing}`}
        >
          <FiArrowLeft size={18} />
        </button>

        <div className="flex min-w-0 items-center gap-1.5 rounded-xl bg-slate-50 px-3 ring-1 ring-slate-200 transition focus-within:bg-white focus-within:ring-2 focus-within:ring-blue-200">
          <label htmlFor="tb-template-name" className="sr-only">Template name</label>
          <input
            id="tb-template-name"
            ref={nameInput}
            value={name}
            maxLength={35}
            placeholder="Template name"
            onChange={(e) => onNameChange(e.target.value)}
            style={{ width: `${Math.min(34, Math.max(14, name.length + 2))}ch` }} // grows with the text
            className="h-11 max-w-full bg-transparent p-0 text-[15px] font-semibold text-slate-900 outline-none placeholder:font-normal placeholder:text-slate-400"
          />
          <button type="button" aria-label="Edit template name" onClick={() => nameInput.current?.focus()} className="inline-flex cursor-pointer bg-transparent p-0.5 text-slate-400 transition hover:text-blue-600">
            <FiEdit2 size={15} />
          </button>
        </div>

        {dirty ? (
          <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-700 ring-1 ring-inset ring-amber-200">Unsaved changes</span>
        ) : (
          !isNew && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200">
              <FiCheck size={11} /> Saved
            </span>
          )
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center rounded-xl bg-slate-50 p-1 ring-1 ring-slate-200">
          <button type="button" aria-label="Zoom out" className={zoomBtn} onClick={onZoomOut}><FiMinus size={14} /></button>
          <span aria-live="polite" className="inline-flex h-9 min-w-[56px] items-center justify-center text-[13px] font-semibold tabular-nums text-slate-800">
            {Math.round(zoom * 100)}%
          </span>
          <button type="button" aria-label="Zoom in" className={zoomBtn} onClick={onZoomIn}><FiPlus size={14} /></button>
        </div>

        <button type="button" onClick={onFit} className={`${ghostBtn} !h-10 !px-3.5`}>
          <FiMaximize size={14} /> Fit Page
        </button>

        <button
          type="button"
          aria-pressed={showGrid}
          onClick={onToggleGrid}
          className={`inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-[13px] font-medium transition ${focusRing} ${
            showGrid ? "bg-blue-50 text-blue-700 ring-1 ring-blue-200" : "bg-transparent text-slate-600 hover:bg-slate-100"
          }`}
        >
          <FiGrid size={14} /> Grid
        </button>

        <Switch checked={previewMode} onChange={onTogglePreview} label="Preview Mode" />

        <DownloadMenu downloading={downloading} onDownload={onDownload} />

        <button
          type="button"
          onClick={onSave}
          disabled={saving}
          className={`inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl bg-linear-to-r from-[#1047D5] to-[#3969FE] px-6 text-[15px] font-semibold text-white shadow-lg shadow-blue-600/30 transition hover:-translate-y-0.5 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0 ${focusRing}`}
        >
          {saving ? (
            <>
              <span className="size-4 animate-spin rounded-full border-2 border-white/45 border-t-white motion-reduce:animate-none" /> Saving...
            </>
          ) : (
            <>
              <FiSave size={16} /> Save Template
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default BuilderToolbar;