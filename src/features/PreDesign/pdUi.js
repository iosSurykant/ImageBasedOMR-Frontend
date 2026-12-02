// Shared Tailwind class strings for the Pre-Design module (replaces preDesignStyles.jsx)
export const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";

export const inputCls =
  "w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100";
export const readOnlyCls = "!cursor-not-allowed !bg-slate-100 !text-slate-400 hover:!border-slate-200";
export const labelCls = "mb-1.5 block text-[13px] font-semibold text-slate-700";

export const primaryBtn = `inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-linear-to-r from-[#1047D5] to-[#3969FE] px-5 py-2.5 text-sm font-semibold tracking-wide text-white shadow-lg shadow-blue-600/30 transition hover:-translate-y-0.5 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0 cursor-pointer ${focusRing}`;
export const ghostBtn = `inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer ${focusRing}`;

export const chipCls =
  "inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-medium text-indigo-700 ring-1 ring-inset ring-indigo-100";

export const modalHead =
  "flex items-center justify-between gap-3 border-b border-slate-100 bg-linear-to-r from-[#EEF3FF] via-white to-[#E6EEFF] px-5 py-4";
export const iconBadge =
  "grid size-10 shrink-0 place-items-center rounded-xl bg-linear-to-br from-[#1047D5] to-[#3969FE] text-white shadow-md shadow-blue-600/25";
export const closeIconBtn = `grid size-9 shrink-0 cursor-pointer place-items-center rounded-lg bg-white text-slate-600 ring-1 ring-slate-200 transition hover:bg-slate-100 disabled:opacity-50 ${focusRing}`;

// frame around an OMR preview
export const previewFrame = "rounded-2xl bg-slate-100 p-3 ring-1 ring-slate-200";


// Wide modals (~75% of the screen, never narrower than a phone-friendly minimum)
export const WIDE_MODAL = "max(75vw, min(100%, 640px))";