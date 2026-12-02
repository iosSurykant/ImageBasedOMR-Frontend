/* eslint-disable react-hooks/set-state-in-effect */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FiSearch, FiPlus, FiX, FiInbox, FiGrid, FiList } from "react-icons/fi";
import { toast } from "react-hot-toast";
import Pagination from "../../components/common/Pagination"
import { getErrorMessage, getTemplateOptions, fetchPreDesignPage, queryTemplates, createPreDesignTemplate, updatePreDesignTemplate, deletePreDesignTemplate, } from "../../services/api/PDService"
import TemplateCard from "./components/TemplateCard";
import TemplateListTable from "./components/TemplateListTable";
import ViewTemplateModal from "./components/ViewTemplateModal";
import TemplateFormModal from "./components/TemplateFormModal";
import DownloadTemplateModal from "./components/DownloadTemplateModal";
import { DeleteModal } from "../../components/common/Delete&Submit";
import { focusRing, primaryBtn } from "./pdUi";
import { usePdPermissions } from "./usePdPermissions";

// Constants
const RANGE = 8; // items per page

const PreDesign = () => {
  // Same saved view (grid / list) as Template Design
  const [view, setView] = useState(() => localStorage.getItem("templateView") || "grid");
  const changeView = (v) => {
    setView(v);
    localStorage.setItem("templateView", v);
  };
  const [search, setSearch] = useState("");
  const [typeFilter] = useState("");
  const [page, setPage] = useState(1);
  const [all, setAll] = useState([]); // templates of the current page only (server side paging)
  const [total, setTotal] = useState(null); // all templates on the server (null = API did not say)
  const [templateOptions, setTemplateOptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState({ mode: null, item: null });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const { canManage } = usePdPermissions(); // superadmin: create + edit + delete. admin: view + download only.

  // The server returns one page; search only narrows the page on screen (the API has no search).
  const data = useMemo(
    () => queryTemplates(all, { search, type: typeFilter, page: 1, range: Math.max(all.length, 1) }),
    [all, search, typeFilter]
  );
  // If the API sends no total, assume a next page exists while the current page comes back full.
  const totalPages =
    total !== null ? Math.max(1, Math.ceil(total / RANGE)) : all.length === RANGE ? page + 1 : page;
  const startIndex = (page - 1) * RANGE;

  // Only the newest request may update the screen, and nothing updates after unmount.
  const requestId = useRef(0);
  useEffect(
    () => () => {
      requestId.current += 1;
    },
    []
  );

  const load = useCallback(async () => {
    requestId.current += 1;
    const id = requestId.current;
    setLoading(true);
    try {
      const { rows, total: count } = await fetchPreDesignPage({ pageNo: page, record: RANGE });
      if (id === requestId.current) {
        setAll(rows);
        setTotal(count);
      }
    } catch (err) {
      if (id === requestId.current) toast.error(getErrorMessage(err, "Failed to load templates"));
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    load();
  }, [load]);

  // "Select Template" options (CreateTest_Template?CreatePreDesign_Temp=true) are only used by the
  // create / edit form, so only the super admin loads them. Other roles never hit this API.
  useEffect(() => {
    if (!canManage) return;
    let alive = true;
    getTemplateOptions()
      .then((opts) => alive && Array.isArray(opts) && setTemplateOptions(opts))
      .catch((e) => alive && toast.error(getErrorMessage(e, "Failed to load template list")));
    return () => {
      alive = false;
    };
  }, [canManage]);

  // If the current page no longer exists (last item on it deleted, filter narrowed), step back.
  useEffect(() => {
    if (!loading && page > totalPages) setPage(totalPages);
    else if (!loading && all.length === 0 && page > 1) setPage((p) => p - 1); // deleted the last item on this page
  }, [loading, page, totalPages, all.length]);

  const closeModal = useCallback(() => setModal({ mode: null, item: null }), []);

  // Only superadmin can create or edit. View and download are open to everyone.
  const open = (mode) => (item) => {
    if ((mode === "edit" || mode === "create") && !canManage) return;
    setModal({ mode, item });
  };

  const handleSave = async (payload) => {
    if (!canManage) return;
    if (modal.mode === "edit") {
      await updatePreDesignTemplate(modal.item.id, payload);
      toast.success("Template updated");
    } else {
      await createPreDesignTemplate(payload);
      toast.success("Template created");
    }
    closeModal();
    if (modal.mode !== "edit" && page !== 1) setPage(1); // page change reloads by itself
    else load();
  };

  const confirmDelete = async () => {
    if (!canManage) return;
    setDeleting(true);
    try {
      await deletePreDesignTemplate(deleteTarget.id);
      toast.success("Template deleted");
      setDeleteTarget(null);
      setIsDeleteModalOpen(false);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to delete template"));
    } finally {
      setDeleting(false);
    }
  };

  const labelFor = (templateId) =>
    templateOptions.find((o) => String(o.id) === String(templateId))?.label;

  const askDelete = (item) => {
    if (!canManage) return;
    setDeleteTarget(item);
    setIsDeleteModalOpen(true);
  };

  const firstLoad = loading && all.length === 0;
  const isEmpty = !loading && data.record.length === 0;
  return (
    <div className="h-full w-full overflow-y-auto bg-white pb-4 font-['outfit']">
      <style>
        {`
          @keyframes pdIn { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
          .pd-in { animation: pdIn 0.5s cubic-bezier(0.16, 1, 0.3, 1) both; }
          @media (prefers-reduced-motion: reduce) { .pd-in { animation: none; } }
        `}
      </style>

      <div className="mx-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_8px_30px_-12px_rgba(16,71,213,0.15)] sm:p-6">
        {/* Header band */}
        <div className="relative mb-6 overflow-hidden rounded-2xl bg-linear-to-r from-[#EEF3FF] via-white to-[#E6EEFF] p-4 ring-1 ring-inset ring-blue-100 sm:p-5">
          <span aria-hidden className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-blue-400/15 blur-2xl" />
          <span aria-hidden className="pointer-events-none absolute -bottom-20 left-1/3 h-40 w-40 rounded-full bg-indigo-400/10 blur-2xl" />

          {/* Wraps instead of squeezing the title: controls drop below when space is tight */}
          <div className="relative flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h3 className="m-0 text-xl font-semibold tracking-wide text-slate-900 sm:text-2xl">Pre-Designed OMR Templates</h3>
                {!firstLoad && (
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-blue-700 shadow-sm ring-1 ring-blue-100">
                    {total ?? all.length} {(total ?? all.length) === 1 ? "template" : "templates"}
                  </span>
                )}
              </div>
              <p className="m-0 mt-1 text-sm text-slate-500">Ready-made sheets you can customise, preview and download.</p>
            </div>

            <div className="flex w-full flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center xl:w-auto xl:flex-nowrap">
              <div className="relative w-full sm:w-72 sm:min-w-0">
                <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                <input
                  type="text"
                  aria-label="Search templates"
                  placeholder="Search templates"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  className="h-11 w-full rounded-xl border border-white bg-white/90 pl-10 pr-10 text-sm text-slate-700 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
                {search && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => {
                      setSearch("");
                      setPage(1);
                    }}
                    className="absolute right-2.5 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
                  >
                    <FiX size={15} />
                  </button>
                )}
              </div>

              <div className="inline-flex h-11 w-fit shrink-0 self-start rounded-xl bg-white p-1 shadow-sm ring-1 ring-slate-200 sm:self-auto" role="group" aria-label="View mode">
                {[["grid", FiGrid], ["list", FiList]].map(([key, Icon]) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={view === key}
                    aria-label={`${key} view`}
                    title={`${key === "grid" ? "Grid" : "List"} view`}
                    onClick={() => changeView(key)}
                    className={`grid w-10 cursor-pointer place-items-center rounded-lg transition ${view === key ? "bg-blue-600 text-white" : "text-slate-500 hover:bg-slate-100"} ${focusRing}`}
                  >
                    <Icon size={17} />
                  </button>
                ))}
              </div>

              {/* Superadmin only */}
              {canManage && (
                <button type="button" className={`${primaryBtn} !h-11 shrink-0 rounded-xl`} onClick={() => open("create")(null)}>
                  <FiPlus size={18} /> Create template
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Content: previous results stay on screen (dimmed) while a refresh loads */}
        {firstLoad ? (
          <div role="status" aria-label="Loading" className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="overflow-hidden rounded-2xl border border-slate-100">
                <div className="h-44 animate-pulse bg-slate-100" />
                <div className="space-y-3 p-4">
                  <div className="h-4 w-1/2 animate-pulse rounded bg-slate-100" />
                  <div className="h-3 w-3/4 animate-pulse rounded bg-slate-50" />
                  <div className="h-3 w-1/3 animate-pulse rounded bg-slate-50" />
                </div>
              </div>
            ))}
          </div>
        ) : isEmpty ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-slate-200 bg-linear-to-b from-[#fafbff] to-white px-4 py-14 text-center">
            <span className="grid size-14 place-items-center rounded-2xl bg-linear-to-br from-[#EAF0FF] to-white text-blue-600 ring-1 ring-blue-100">
              <FiInbox size={24} />
            </span>
            <div>
              <p className="m-0 text-base font-semibold text-slate-800">{search ? "No matching templates" : "No templates yet"}</p>
              <p className="m-0 mt-1 text-sm text-slate-500">
                {search
                  ? "Try a different name, or clear the search."
                  : canManage
                    ? "Create your first pre-designed template to get started."
                    : "No templates have been added yet."}
              </p>
            </div>
            {search ? (
              <button type="button" onClick={() => setSearch("")} className="rounded-lg border border-blue-600 px-4 py-2 text-xs font-semibold text-blue-600 transition hover:bg-blue-50 cursor-pointer">
                Clear search
              </button>
            ) : (
              canManage && (
                <button type="button" className={primaryBtn} onClick={() => open("create")(null)}>
                  <FiPlus size={18} /> Create template
                </button>
              )
            )}
          </div>
        ) : (
          <div aria-busy={loading} className={`transition-opacity duration-150 ${loading ? "pointer-events-none opacity-55" : ""}`}>
            {view === "grid" ? (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                {data.record.map((item, i) => (
                  <div key={item.id} style={{ animationDelay: `${Math.min(i, 11) * 50}ms` }} className="pd-in flex min-w-0">
                    <TemplateCard
                      item={item}
                      sr={startIndex + i + 1}
                      onView={() => open("view")(item)}
                      onEdit={canManage ? () => open("edit")(item) : undefined}
                      onDelete={canManage ? () => askDelete(item) : undefined}
                      onDownload={() => open("download")(item)}
                    />
                  </div>
                ))}
              </div>
            ) : (
              <TemplateListTable
                records={data.record}
                startIndex={startIndex}
                onView={open("view")}
                onEdit={canManage ? open("edit") : undefined}
                onDelete={canManage ? askDelete : undefined}
                onDownload={open("download")}
              />
            )}
          </div>
        )}

        {data.record.length > 0 && (
          <div className="mt-6 flex flex-col items-center justify-between gap-3 sm:flex-row">
            <span className="text-xs text-slate-500">
              {search
                ? `${data.record.length} of ${all.length} on this page match`
                : `Showing ${startIndex + 1}-${startIndex + data.record.length}${total !== null ? ` of ${total}` : ""} templates`}
            </span>
            {totalPages > 1 && (
              <Pagination totalPages={totalPages} currentPage={page} onPageChange={setPage} className="my-0" />
            )}
          </div>
        )}
      </div>

      {modal.mode === "view" && (
        <ViewTemplateModal item={modal.item} templateLabel={labelFor(modal.item?.templateId)} onClose={closeModal} />
      )}
      {modal.mode === "download" && <DownloadTemplateModal item={modal.item} onClose={closeModal} />}
      {canManage && (modal.mode === "create" || modal.mode === "edit") && (
        <TemplateFormModal
          mode={modal.mode}
          item={modal.item}
          templateOptions={templateOptions}
          onClose={closeModal}
          onSubmit={handleSave}
        />
      )}

      <DeleteModal
        isOpen={isDeleteModalOpen}
        onClose={() => { setIsDeleteModalOpen(false); setDeleteTarget(null); }}
        onConfirm={confirmDelete}
        title="Delete Template"
        description="This removes the template. You can't undo it."
        itemName={deleteTarget?.name || deleteTarget?.id}
        isLoading={deleting}
        confirmText="Delete template"
      />
    </div>
  );
};

export default PreDesign;