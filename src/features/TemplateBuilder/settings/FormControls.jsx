import React from "react";
import { FiUpload, FiX } from "react-icons/fi";

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";

// Shared look for inputs / buttons in the properties panel (replaces cd-input, cd-label, cd-btn-ghost)
export const inputCls =
  "h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100";
export const labelCls = "mb-1.5 block text-xs font-semibold text-slate-600";
export const ghostBtn = `inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-50 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${focusRing}`;
export const dashedAddBtn = `inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-blue-300 bg-blue-50/40 text-sm font-semibold text-blue-600 transition hover:bg-blue-50 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${focusRing}`;

/** A block of the properties panel with a small title. */
export const Block = ({ title, children }) => (
  <div className="border-b border-slate-100 p-4 last:border-b-0">
    {title && (
      <div className="mb-3 flex items-center gap-2 text-xs font-semibold tracking-wide text-slate-700">
        <span aria-hidden className="h-3.5 w-1 rounded-full bg-linear-to-b from-[#1047D5] to-[#3969FE]" />
        {title}
      </div>
    )}
    {children}
  </div>
);

/** Row of selectable cards (Style 01 / Style 02, 2 / 3 / 4 columns ...). */
export const OptionCards = ({ value, options, onChange, label, columns = 2 }) => (
  <div role="radiogroup" aria-label={label} className="grid gap-2" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
    {options.map((o) => {
      const on = o.value === value;
      return (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={on}
          onClick={() => onChange(o.value)}
          className={`h-10 cursor-pointer rounded-xl border text-[13px] transition ${focusRing} ${
            on
              ? "border-blue-500 bg-blue-50 font-semibold text-blue-700 ring-2 ring-blue-100"
              : "border-slate-200 bg-white font-medium text-slate-700 hover:border-blue-300 hover:bg-slate-50"
          }`}
        >
          {o.label}
        </button>
      );
    })}
  </div>
);

export const TextField = ({ label, value, onChange, placeholder, maxLength = 80 }) => (
  <label className="mb-3 block last:mb-0">
    <span className={labelCls}>{label}</span>
    <input className={inputCls} value={value ?? ""} maxLength={maxLength} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
  </label>
);

/** Number input that keeps the value between min and max. */
export const NumberField = ({ label, value, onChange, min = 1, max = 100 }) => (
  <label className="mb-3 block last:mb-0">
    <span className={labelCls}>{label}</span>
    <input
      type="number"
      className={`${inputCls} tabular-nums`}
      value={value}
      min={min}
      max={max}
      onChange={(e) => {
        const n = parseInt(e.target.value, 10);
        if (Number.isNaN(n)) return;
        onChange(Math.max(min, Math.min(max, n)));
      }}
    />
  </label>
);

export const Toggle = ({ checked, onChange, label }) => (
  <label className="flex cursor-pointer items-center gap-2 text-[13px] text-slate-700">
    <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="size-4 accent-blue-600" />
    {label}
  </label>
);

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
/** Picks an image and returns it as a data URL (the builder and the PNG export both use data URLs). */
export const ImagePicker = ({ label, value, onChange }) => {
  const pick = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) return;
    if (file.size > MAX_IMAGE_BYTES) {
      window.alert("Please choose an image smaller than 2 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => onChange(reader.result);
    reader.readAsDataURL(file);
  };

  return (
    <div className="mb-3 last:mb-0">
      <span className={labelCls}>{label}</span>
      <div className="flex items-center gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-2.5">
        <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white shadow-sm ring-1 ring-slate-200">
          {value ? <img src={value} alt="" className="size-full object-contain" /> : <FiUpload size={16} className="text-slate-400" />}
        </div>
        <label className={`${ghostBtn} !h-9 !px-3.5 !text-xs`}>
          {value ? "Change" : "Upload"}
          <input type="file" accept="image/*" className="sr-only" onChange={pick} />
        </label>
        {value && (
          <button
            type="button"
            aria-label={`Remove ${label}`}
            onClick={() => onChange(null)}
            className={`ml-auto grid size-8 cursor-pointer place-items-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-500 ${focusRing}`}
          >
            <FiX size={15} />
          </button>
        )}
      </div>
    </div>
  );
};