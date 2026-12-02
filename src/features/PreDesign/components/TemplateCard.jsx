import React from "react";
import { LuFileText } from "react-icons/lu";
import { FiEye, FiDownload } from "react-icons/fi";
import OmrPreview from "./OmrPreview";
import TemplateActionMenu from "./TemplateActionMenu";
import { chipCls, focusRing } from "../pdUi";

const TemplateCard = ({ item, sr, onView, onEdit, onDelete, onDownload }) => (
  <div className="group flex min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:-translate-y-1 hover:border-blue-200 hover:shadow-[0_16px_32px_-14px_rgba(16,71,213,0.35)]">
    <div
      onClick={onView}
      role="button"
      tabIndex={0}
      aria-label={`View ${item.id}`}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onView();
        }
      }}
      className={`relative h-44 cursor-pointer overflow-hidden bg-linear-to-br from-slate-100 to-slate-200/70 p-3 ${focusRing}`}
    >
      <div className="h-full transition duration-500 group-hover:scale-[1.04] motion-reduce:transition-none">
        <OmrPreview src={item.imgUrl} alt={`${item.id} preview`} />
      </div>
      <span className="absolute left-3 top-3 rounded-md bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-slate-600 shadow-sm backdrop-blur">
        #{String(sr).padStart(2, "0")}
      </span>
      <span className="pointer-events-none absolute inset-0 grid place-items-center bg-slate-900/0 opacity-0 transition group-hover:bg-slate-900/20 group-hover:opacity-100">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-blue-700 shadow-lg">
          <FiEye size={14} /> Preview
        </span>
      </span>
    </div>

    <div className="flex flex-1 flex-col p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[11px] font-medium tracking-wide text-slate-400">Template ID</div>
          <div className="mt-0.5 text-base font-semibold text-slate-900">{item.id}</div>
          <div title={item.name} className="mt-0.5 truncate text-sm font-semibold text-blue-700">
            {item.name}
          </div>
        </div>
        <TemplateActionMenu onView={onView} onEdit={onEdit} onDelete={onDelete} onDownload={onDownload} />
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {(item.fields || []).map((f) => (
          <span key={f} className={chipCls}>
            {f}
          </span>
        ))}
      </div>

      <div className="mt-auto flex flex-wrap items-center justify-between gap-x-2 gap-y-2.5 border-t border-slate-100 pt-3 text-xs text-slate-500">
        <span className="inline-flex min-w-0 items-center gap-2">
          <span className="grid size-6 shrink-0 place-items-center rounded-md bg-blue-50 text-blue-600">
            <LuFileText size={13} />
          </span>
          Questions: 1-{item.questions}
        </span>
        {onDownload && (
          <button
            type="button"
            onClick={onDownload}
            className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-linear-to-r from-[#1047D5] to-[#3969FE] px-3 py-1.5 text-xs font-semibold text-white shadow-sm shadow-blue-600/30 transition hover:brightness-110 ${focusRing}`}
          >
            <FiDownload size={13} /> Download
          </button>
        )}
      </div>
    </div>
  </div>
);

export default TemplateCard;