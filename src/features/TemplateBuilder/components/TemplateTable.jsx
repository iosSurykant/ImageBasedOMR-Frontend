import { useState } from "react";
import { FiEye, FiEdit2, FiTrash2, FiUser, FiClock } from "react-icons/fi";
import { toast } from "react-hot-toast";
import { DownloadMenu } from "./BuilderToolbar";
import { downloadTemplateById } from "../downloadTemplate";
import { timeAgo } from "../timeAgo";

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";
const th = "px-4 py-3 text-center font-semibold";

// A4 thumbnail (real image when the API sends one, otherwise a small sheet drawing)
const Thumb = ({ src, name }) => (
  <div className="relative aspect-[210/297] w-10 shrink-0 overflow-hidden rounded-md bg-white shadow-sm ring-1 ring-slate-200">
    {src ? (
      <img src={src} alt={`${name} thumbnail`} className="size-full object-cover object-top" />
    ) : (
      <div className="p-1">
        <div className="mx-auto mb-1 h-[3px] w-[70%] rounded-full bg-blue-300" />
        <div className="mb-1 h-1.5 rounded-[2px] bg-slate-100" />
        <div className="grid grid-cols-4 gap-[2px]">
          {Array.from({ length: 8 }, (_, i) => (
            <span key={i} className="aspect-square rounded-full bg-blue-100" />
          ))}
        </div>
      </div>
    )}
  </div>
);

// download icon of one row: loads that template, then saves it as PNG / JPEG / PDF
const RowDownload = ({ item }) => {
  const [busy, setBusy] = useState(false);
  const run = async (format) => {
    if (busy) return;
    setBusy(true);
    try {
      await downloadTemplateById(item.id, format);
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || "Could not download the template");
    } finally {
      setBusy(false);
    }
  };
  return <DownloadMenu iconOnly downloading={busy} onDownload={run} />;
};

const Actions = ({ item, onView, onEdit, onDelete, size = "h-9" }) => (
  <div className="flex items-center justify-center gap-2">
    <button
      type="button"
      aria-label={`View ${item.name}`}
      title="View"
      onClick={() => onView(item)}
      className={`grid ${size} w-9 cursor-pointer place-items-center rounded-lg bg-slate-100 text-slate-600 transition hover:bg-blue-50 hover:text-blue-600 ${focusRing}`}
    >
      <FiEye size={15} />
    </button>
    <RowDownload item={item} />
    <button
      type="button"
      aria-label={`Edit ${item.name}`}
      onClick={() => onEdit(item)}
      className={`inline-flex ${size} cursor-pointer items-center gap-2 rounded-lg bg-blue-600 px-3 text-xs font-semibold text-white transition hover:brightness-110 ${focusRing}`}
    >
      <FiEdit2 size={14} /> Edit
    </button>
    <button
      type="button"
      aria-label={`Delete ${item.name}`}
      title="Delete"
      onClick={() => onDelete(item)}
      className={`grid ${size} w-9 cursor-pointer place-items-center rounded-lg border border-rose-100 bg-rose-50/60 text-rose-500 transition hover:bg-rose-100 ${focusRing}`}
    >
      <FiTrash2 size={15} />
    </button>
  </div>
);

/** Custom Design list: cards on small screens, table (Sr. No., Template, Description, Updated, Actions) on md+. */
const TemplateTable = ({ records, startIndex = 0, onView, onEdit, onDelete }) => (
  <>
    {/* Mobile */}
    <div className="space-y-3 md:hidden">
      {records.map((item, i) => (
        <article key={item.id} className="rounded-2xl border border-slate-200 bg-white p-3">
          <div className="flex items-start gap-3">
            <Thumb src={item.thumbnail} name={item.name} />
            <div className="min-w-0 flex-1">
              <h3 className="m-0 truncate text-sm font-semibold text-slate-900" title={item.name}>{item.name}</h3>
              <p className="m-0 text-xs text-slate-400">#{startIndex + i + 1} · Updated {timeAgo(item.updatedAt)}</p>
              <p className="m-0 mt-1 line-clamp-2 text-xs text-slate-500">{item.description || "No description added."}</p>
            </div>
          </div>
          <div className="mt-3 border-t border-slate-100 pt-3">
            <Actions item={item} onView={onView} onEdit={onEdit} onDelete={onDelete} />
          </div>
        </article>
      ))}
    </div>

    {/* md and up */}
    <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 md:block">
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <th className={`${th} w-20 whitespace-nowrap`}>Sr.</th>
            <th className={th}>Template</th>
            <th className={`${th} hidden xl:table-cell`}>Description</th>
            <th className={th}>Updated</th>
            <th className={th}>Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {records.map((item, i) => (
            <tr key={item.id} className="transition hover:bg-slate-50/70">
              <td className="relative px-4 py-3 text-center font-medium text-slate-400">
                <span aria-hidden className="absolute inset-y-0 left-0 w-1.5 bg-linear-to-b from-[#1047D5] to-[#3969FE]" />
                {startIndex + i + 1}
              </td>
              <td className="px-4 py-3">
                <div className="flex items-center justify-center gap-3">
                  <Thumb src={item.thumbnail} name={item.name} />
                  <div className="min-w-0">
                    <div className="max-w-40 truncate font-semibold text-slate-900 xl:max-w-60" title={item.name}>{item.name}</div>
                    <div className="inline-flex items-center gap-1 text-xs text-slate-400"><FiUser size={11} /> {item.createdBy || "Admin"}</div>
                  </div>
                </div>
              </td>
              <td className="hidden max-w-xs px-4 py-3 text-center text-slate-500 xl:table-cell">
                <span className="line-clamp-2">{item.description || "No description added."}</span>
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-center text-slate-500">
                <span className="inline-flex items-center gap-1.5"><FiClock size={12} /> {timeAgo(item.updatedAt)}</span>
              </td>
              <td className="px-4 py-3"><Actions item={item} onView={onView} onEdit={onEdit} onDelete={onDelete} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </>
);

export default TemplateTable;