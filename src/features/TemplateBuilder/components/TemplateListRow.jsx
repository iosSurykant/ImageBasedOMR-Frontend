import { FiEye, FiTrash2, FiEdit2, FiUser, FiClock } from "react-icons/fi";
import { timeAgo } from "../timeAgo";

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";

/** A4 thumbnail. Shows the real image when the API sends `thumbnail`, otherwise a mini sheet drawing. */
const Thumb = ({ src, name }) => (
  <div
    className={`relative aspect-[210/297] w-12 shrink-0 overflow-hidden rounded-md bg-white shadow-md shadow-slate-900/10 ring-1 ring-slate-200 transition group-hover:shadow-lg group-hover:shadow-blue-600/15 sm:w-14 ${
      src ? "" : "p-1.5"
    }`}
  >
    {src ? (
      <img src={src} alt={`${name} thumbnail`} className="size-full object-cover object-top" />
    ) : (
      <>
        <div className="mx-auto mb-1 h-[3px] w-[70%] rounded-full bg-blue-300" />
        <div className="mb-1 h-2 rounded-[2px] bg-slate-100" />
        <div className="mb-1 h-5 rounded-[2px] bg-slate-100" />
        <div className="grid grid-cols-4 gap-[2px]">
          {Array.from({ length: 12 }, (_, i) => (
            <span key={i} className="aspect-square rounded-full bg-blue-100" />
          ))}
        </div>
      </>
    )}
  </div>
);

/** One row of the Template List: thumbnail, name, "Created by ... Last updated ...", and actions. */
const TemplateListRow = ({ item, onView, onEdit, onDelete }) => (
  <div className="group relative flex flex-wrap items-center gap-x-4 gap-y-3 overflow-hidden rounded-xl border border-slate-200 bg-white py-3.5 pl-6 pr-4 transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-[0_10px_24px_-10px_rgba(16,71,213,0.28)]">
    <span aria-hidden className="absolute inset-y-0 left-0 w-1.5 bg-linear-to-b from-[#1047D5] to-[#3969FE]" />

    <Thumb src={item.thumbnail} name={item.name} />

    <div className="min-w-0 flex-[1_1_200px]">
      <div title={item.name} className="truncate text-[15px] font-semibold text-slate-900">
        {item.name}
      </div>
      <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="grid size-5 place-items-center rounded-full bg-blue-50 text-blue-600"><FiUser size={11} /></span>
          {item.createdBy || "Admin"}
        </span>
        <span className="inline-flex items-center gap-1.5 text-slate-400">
          <FiClock size={12} /> Updated {timeAgo(item.updatedAt)}
        </span>
      </div>
    </div>

    <div className="ml-auto flex items-center gap-2 max-sm:w-full max-sm:border-t max-sm:border-slate-100 max-sm:pt-3">
      <button
        type="button"
        aria-label={`View ${item.name}`}
        title="View"
        onClick={onView}
        className={`grid size-10 cursor-pointer place-items-center rounded-xl bg-slate-100 text-slate-600 transition hover:bg-blue-50 hover:text-blue-600 ${focusRing}`}
      >
        <FiEye size={16} />
      </button>
      <button
        type="button"
        aria-label={`Edit ${item.name}`}
        onClick={onEdit}
        className={`inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-linear-to-r from-[#1047D5] to-[#3969FE] px-4 text-xs font-semibold tracking-wide text-white shadow-sm shadow-blue-600/25 transition hover:brightness-110 max-sm:flex-1 ${focusRing}`}
      >
        <FiEdit2 size={14} /> Edit
      </button>
      <button
        type="button"
        aria-label={`Delete ${item.name}`}
        title="Delete"
        onClick={onDelete}
        className={`grid size-10 cursor-pointer place-items-center rounded-xl border border-rose-100 bg-rose-50/60 text-rose-500 transition hover:bg-rose-100 hover:text-rose-600 ${focusRing}`}
      >
        <FiTrash2 size={16} />
      </button>
    </div>
  </div>
);

export default TemplateListRow;