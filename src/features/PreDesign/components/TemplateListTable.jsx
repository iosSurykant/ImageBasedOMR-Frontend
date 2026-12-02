import React from "react";
import { LuFileText } from "react-icons/lu";
import { FiDownload } from "react-icons/fi";
import OmrPreview from "./OmrPreview";
import TemplateActionMenu from "./TemplateActionMenu";
import { chipCls, focusRing } from "../pdUi";

const th = "whitespace-nowrap bg-slate-50 px-4 py-3 text-center text-xs font-semibold uppercase tracking-wide text-slate-500";
const td = "border-t border-slate-100 px-4 py-3 align-middle text-sm text-slate-600";
const dlBtn = `inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-linear-to-r from-[#1047D5] to-[#3969FE] px-3 py-1.5 text-xs font-semibold text-white shadow-sm shadow-blue-600/30 transition hover:brightness-110 ${focusRing}`;

const Thumb = ({ item, onView, className }) => (
  <div
    role="button"
    tabIndex={0}
    aria-label={`View ${item.id}`}
    onClick={() => onView(item)}
    onKeyDown={(e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onView(item);
      }
    }}
    className={`cursor-pointer rounded-md bg-slate-100 p-1 shadow-sm ring-1 ring-slate-200 transition hover:ring-blue-300 ${focusRing} ${className}`}
  >
    <OmrPreview src={item.imgUrl} alt={`${item.id} preview`} />
  </div>
);

const Fields = ({ item, center }) => (
  <div className={`flex flex-wrap gap-1.5 ${center ? "justify-center" : ""}`}>
    {(item.fields || []).map((f) => (
      <span key={f} className={chipCls}>
        {f}
      </span>
    ))}
  </div>
);

const Range = ({ item }) => (
  <span className="inline-flex items-center gap-2 text-xs text-slate-500">
    <span className="grid size-6 shrink-0 place-items-center rounded-md bg-blue-50 text-blue-600">
      <LuFileText size={13} />
    </span>
    Questions: 1-{item.questions}
  </span>
);

const Actions = ({ item, onView, onEdit, onDelete, onDownload }) => (
  <TemplateActionMenu
    onView={() => onView(item)}
    onEdit={onEdit ? () => onEdit(item) : undefined}
    onDelete={onDelete ? () => onDelete(item) : undefined}
    onDownload={onDownload ? () => onDownload(item) : undefined}
  />
);

const TemplateListTable = ({ records, startIndex, onView, onEdit, onDelete, onDownload }) => (
  <>
    {/* Small and medium screens: stacked rows, nothing scrolls sideways */}
    <div className="space-y-3 xl:hidden">
      {records.map((item, i) => (
        <div key={item.id} className="rounded-2xl border border-slate-200 bg-white p-3.5 transition hover:border-blue-200 sm:p-4">
          <div className="flex gap-3.5">
            <div className="relative shrink-0">
              <Thumb item={item} onView={onView} className="h-[84px] w-[66px] sm:h-[100px] sm:w-[78px]" />
              <span className="absolute -left-1.5 -top-1.5 rounded-md bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 shadow-sm ring-1 ring-slate-200">
                #{String(startIndex + i + 1).padStart(2, "0")}
              </span>
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="break-words text-sm font-semibold text-slate-900">{item.name}</div>
                  <div className="mt-0.5 text-xs text-slate-400">Template ID: {item.id}</div>
                </div>
                <div className="-mr-1.5 -mt-1.5 shrink-0">
                  <Actions item={item} onView={onView} onEdit={onEdit} onDelete={onDelete} onDownload={onDownload} />
                </div>
              </div>
              <div className="mt-2.5">
                <Fields item={item} />
              </div>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2.5 border-t border-slate-100 pt-3">
            <Range item={item} />
            {onDownload && (
              <button type="button" aria-label={`Download ${item.name}`} onClick={() => onDownload(item)} className={dlBtn}>
                <FiDownload size={13} /> Download
              </button>
            )}
          </div>
        </div>
      ))}
    </div>

    {/* Wide screens: table */}
    <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 xl:block">
      <table className="w-full border-collapse text-left text-sm">
        <thead>
          <tr>
            <th className={`${th} w-[90px]`}>Sr.</th>
            <th className={`${th} w-[100px]`}>Template</th>
            <th className={th}>Template details</th>
            <th className={th}>Fields</th>
            <th className={th}>Range</th>
            <th className={`${th} w-[210px]`}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {records.map((item, i) => (
            <tr key={item.id} className="transition-colors hover:bg-[#f4f7ff]">
              <td className={`${td} relative text-center font-medium text-slate-400`}>
                <span aria-hidden className="absolute inset-y-0 left-0 w-1.5 bg-linear-to-b from-[#1047D5] to-[#3969FE]" />
                {startIndex + i + 1}
              </td>
              <td className={td}>
                <Thumb item={item} onView={onView} className="mx-auto h-[60px] w-12" />
              </td>
              <td className={`${td} text-center`}>
                <div className="font-semibold text-slate-900">{item.name}</div>
                <div className="mt-0.5 text-xs text-slate-400">Template ID: {item.id}</div>
              </td>
              <td className={td}>
                <Fields item={item} center />
              </td>
              <td className={`${td} whitespace-nowrap text-center`}>
                <Range item={item} />
              </td>
              <td className={`${td} text-center`}>
                <div className="inline-flex items-center gap-2">
                  {onDownload && (
                    <button type="button" aria-label={`Download ${item.name}`} onClick={() => onDownload(item)} className={dlBtn}>
                      <FiDownload size={13} /> Download
                    </button>
                  )}
                  <Actions item={item} onView={onView} onEdit={onEdit} onDelete={onDelete} onDownload={onDownload} />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </>
);

export default TemplateListTable;