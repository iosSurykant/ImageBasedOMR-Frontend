import React, { useState } from "react";
import { FiChevronDown, FiPlus, FiTrash2, FiFile } from "react-icons/fi";
import { PAGE_SIZES } from "../builderConfig";

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";

/**
 * "Pages" dropdown floating on the top-left of the canvas:
 * a list of paper-size cards, the active one is outlined in blue.
 * On phones it becomes a normal block above the page with a sideways strip of sizes.
 */
export const PagesPanel = ({ pageSize, onSizeChange }) => {
  const [open, setOpen] = useState(true);

  return (
    <div className="absolute left-0 top-0 z-[5] w-28 overflow-hidden rounded-br-2xl bg-white/95 shadow-[0_10px_30px_rgba(15,23,42,0.15)] ring-1 ring-slate-200 backdrop-blur max-md:static max-md:w-full max-md:rounded-none max-md:shadow-none max-md:ring-0">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={`flex h-[46px] w-full cursor-pointer items-center justify-between gap-1.5 bg-linear-to-r from-[#F4F7FF] to-white px-3.5 text-sm font-semibold text-slate-800 ${focusRing} ${open ? "border-b border-slate-100" : ""}`}
      >
        <span className="flex items-center gap-1.5"><FiFile size={14} className="text-blue-600" /> Pages</span>
        <FiChevronDown size={16} className={`text-slate-400 transition-transform ${open ? "" : "-rotate-90"}`} />
      </button>

      {open && (
        <div
          role="radiogroup"
          aria-label="Page size"
          className="flex max-h-[440px] flex-col gap-2.5 overflow-y-auto px-3.5 py-3 [scrollbar-width:none] max-md:max-h-none max-md:flex-row max-md:overflow-x-auto [&::-webkit-scrollbar]:hidden"
        >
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
                className={`flex aspect-[82/116] w-full shrink-0 cursor-pointer items-center justify-center rounded-lg border-2 text-lg font-bold transition max-md:w-16 max-md:flex-none ${focusRing} ${
                  on
                    ? "border-blue-500 bg-blue-50 text-blue-700 shadow-[0_0_0_3px_rgba(37,99,235,0.12)]"
                    : "border-slate-200 bg-white text-slate-500 shadow-sm hover:border-blue-300 hover:text-blue-600"
                }`}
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
  <div className="flex flex-wrap items-center justify-center gap-2 border-t border-slate-100 bg-slate-50/60 px-3 py-2.5">
    <span className="mr-1 text-xs font-medium text-slate-500">Sheet</span>
    {pages.map((p, i) => {
      const on = p.id === activePageId;
      return (
        <button
          key={p.id}
          type="button"
          aria-label={`Sheet ${i + 1}`}
          aria-current={on}
          onClick={() => onSelect(p.id)}
          className={`size-8 cursor-pointer rounded-lg text-xs font-semibold transition ${focusRing} ${
            on
              ? "bg-linear-to-br from-[#1047D5] to-[#3969FE] text-white shadow-md shadow-blue-600/25"
              : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-blue-50 hover:text-blue-600"
          }`}
        >
          {i + 1}
        </button>
      );
    })}
    <button
      type="button"
      onClick={onAdd}
      className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-dashed border-blue-300 bg-blue-50/40 px-3 text-xs font-semibold text-blue-600 transition hover:bg-blue-50 ${focusRing}`}
    >
      <FiPlus size={13} /> Add sheet
    </button>
    {pages.length > 1 && (
      <button
        type="button"
        aria-label="Delete this sheet"
        title="Delete this sheet"
        onClick={() => onRemove(activePageId)}
        className={`grid size-8 cursor-pointer place-items-center rounded-lg border border-rose-100 bg-rose-50/60 p-0 text-rose-500 transition hover:bg-rose-100 ${focusRing}`}
      >
        <FiTrash2 size={13} />
      </button>
    )}
  </div>
);

export default PagesPanel;