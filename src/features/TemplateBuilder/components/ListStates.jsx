import React from "react";
import { FiInbox, FiSearch, FiAlertTriangle, FiPlus, FiRefreshCw, FiX } from "react-icons/fi";

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";
const primaryBtn = `inline-flex items-center justify-center gap-2 rounded-xl bg-linear-to-r from-[#1047D5] to-[#3969FE] px-5 py-2.5 text-sm font-semibold tracking-wide text-white shadow-lg shadow-blue-600/30 transition hover:brightness-110 cursor-pointer ${focusRing}`;
const ghostBtn = `inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-50 cursor-pointer ${focusRing}`;

/** Loading: rows shaped like the real rows. */
export const ListSkeleton = ({ count = 5 }) => (
  <div role="status" aria-live="polite" className="flex flex-col gap-3">
    {Array.from({ length: count }, (_, i) => (
      <div key={i} className="flex items-center gap-4 rounded-xl border border-slate-100 bg-white py-3.5 pl-6 pr-4">
        <div className="aspect-[210/297] w-12 shrink-0 animate-pulse rounded-md bg-slate-100 sm:w-14" />
        <div className="flex-1">
          <div className="h-4 w-[45%] animate-pulse rounded bg-slate-100" />
          <div className="mt-2.5 h-3 w-[30%] animate-pulse rounded bg-slate-50" />
        </div>
        <div className="hidden h-10 w-[140px] animate-pulse rounded-xl bg-slate-50 sm:block" />
      </div>
    ))}
    <span className="sr-only">Loading templates...</span>
  </div>
);

const Message = ({ icon, title, text, action, danger, alert }) => (
  <div role={alert ? "alert" : undefined} className="flex flex-col items-center rounded-2xl border border-dashed border-slate-200 bg-linear-to-b from-[#fafbff] to-white px-4 py-14 text-center">
    <div
      className={`mb-4 grid size-16 place-items-center rounded-2xl shadow-sm ${
        danger ? "bg-rose-50 text-rose-500" : "bg-linear-to-br from-[#EAF0FF] to-white text-blue-600 ring-1 ring-blue-100"
      }`}
    >
      {icon}
    </div>
    <div className="text-base font-semibold text-slate-800">{title}</div>
    <div className="mx-auto mt-1.5 max-w-[420px] text-sm leading-6 text-slate-500">{text}</div>
    {action}
  </div>
);

export const EmptyList = ({ onCreate }) => (
  <Message
    icon={<FiInbox size={26} />}
    title="No templates yet"
    text="Create your first custom OMR template and it will appear here."
    action={<button type="button" className={`${primaryBtn} mt-5`} onClick={onCreate}><FiPlus size={18} /> Create template</button>}
  />
);
export const NoResults = ({ onClear }) => (
  <Message
    icon={<FiSearch size={26} />}
    title="No templates found"
    text="Try a different name, or clear the search."
    action={<button type="button" className={`${ghostBtn} mt-5`} onClick={onClear}><FiX size={16} /> Clear search</button>}
  />
);

/** Error: the request failed. */
export const ListError = ({ message, onRetry }) => (
  <Message
    alert
    danger
    icon={<FiAlertTriangle size={26} />}
    title="Couldn't load templates"
    text={message || "Check your connection and try again."}
    action={<button type="button" className={`${primaryBtn} mt-5`} onClick={onRetry}><FiRefreshCw size={15} /> Try again</button>}
  />
);

/** Centered loading spinner (used by the builder and the detail page). */
export const Spinner = ({ label = "Loading..." }) => (
  <div role="status" className="py-12 text-center">
    <div className="mx-auto size-9 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600 motion-reduce:animate-[spin_2s_linear_infinite]" />
    <p className="m-0 mt-3 text-sm text-slate-400">{label}</p>
    <span className="sr-only">{label}</span>
  </div>
);