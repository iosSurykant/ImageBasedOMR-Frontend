/* eslint-disable react-hooks/set-state-in-effect */
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiSearch, FiPlus, FiX } from "react-icons/fi";
import { toast } from "react-hot-toast";
import { getCustomDesignList, deleteCustomDesign } from "../../services/api/CDService"
import Pagination from "../../components/common/Pagination";
import TemplateTable from "./components/TemplateTable";
import { DeleteModal } from "../../components/common/Delete&Submit";
import { ListSkeleton, EmptyList, NoResults, ListError } from "./components/ListStates";

const RANGE = 10;
const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";

const TemplateList = () => {
  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [applied, setApplied] = useState(""); // debounced copy that is sent to the API
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ record: [], count: 0 }); // count null = API sent no total
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const requestId = useRef(0); // ignore responses from outdated requests
  // Total unknown: assume a next page exists while the current page comes back full
  const totalPages = data.count !== null
    ? Math.max(1, Math.ceil(data.count / RANGE))
    : data.record.length === RANGE ? page + 1 : page;

  // debounce typing, then go back to page 1
  useEffect(() => {
    const t = setTimeout(() => {
      setApplied(search.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    requestId.current += 1;
    const id = requestId.current;
    setLoading(true);
    setError("");
    try {
      const res = await getCustomDesignList({ search: applied, page, range: RANGE });
      if (id === requestId.current) setData(res);
    } catch (err) {
      if (id === requestId.current) setError(err?.response?.data?.message || err?.message || "Something went wrong.");
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [applied, page]);

  useEffect(() => {
    load();
  }, [load]);

  // nothing updates after leaving the page
  useEffect(
    () => () => {
      requestId.current += 1;
    },
    []
  );

  const goCreate = () => navigate("/app/custom-design/create");
  const goView = (item) => navigate(`/app/custom-design/view/${item.id}`);
  const goEdit = (item) => navigate(`/app/custom-design/edit/${item.id}`);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteCustomDesign(deleteTarget.id);
      toast.success("Template deleted successfully");
      setDeleteTarget(null);
      setIsDeleteModalOpen(false);
      // deleted the last row of a page: go to the previous page, otherwise reload this one
      if (data.record.length === 1 && page > 1) setPage(page - 1);
      else await load();
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || "Failed to delete template");
    } finally {
      setDeleting(false);
    }
  };

  const hasRows = data.record.length > 0;
  const from = (page - 1) * RANGE + 1;

  const renderContent = () => {
    if (loading && !hasRows) return <ListSkeleton count={RANGE} />;
    if (error && !hasRows) return <ListError message={error} onRetry={load} />;
    if (!hasRows) return applied ? <NoResults onClear={() => setSearch("")} /> : <EmptyList onCreate={goCreate} />;
    // previous rows stay on screen (dimmed) while a new page loads
    return (
      <div aria-busy={loading} className={`transition-opacity duration-150 ${loading ? "pointer-events-none opacity-55" : ""}`}>
        <TemplateTable
          records={data.record}
          startIndex={(page - 1) * RANGE}
          onView={goView}
          onEdit={goEdit}
          onDelete={(item) => { setDeleteTarget(item); setIsDeleteModalOpen(true); }}
        />
      </div>
    );
  };

  return (
    <div className="h-full w-full overflow-y-auto bg-white pb-4 font-['outfit']">
      <div className="mx-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_8px_30px_-12px_rgba(16,71,213,0.15)] sm:p-6">
        {/* Header band */}
        <div className="relative mb-6 overflow-hidden rounded-2xl bg-linear-to-r from-[#EEF3FF] via-white to-[#E6EEFF] p-4 ring-1 ring-inset ring-blue-100 sm:p-5">
          <span aria-hidden className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-blue-400/15 blur-2xl" />
          <span aria-hidden className="pointer-events-none absolute -bottom-20 left-1/3 h-40 w-40 rounded-full bg-indigo-400/10 blur-2xl" />

          {/* Wraps instead of squeezing the title: controls drop below when space is tight */}
          <div className="relative flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h3 className="m-0 text-xl font-semibold tracking-wide text-slate-900 sm:text-2xl">All Custom Templates</h3>
                {!loading || hasRows ? (
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-blue-700 shadow-sm ring-1 ring-blue-100">
                    {data.count ?? (page - 1) * RANGE + data.record.length} {(data.count ?? (page - 1) * RANGE + data.record.length) === 1 ? "template" : "templates"}
                  </span>
                ) : null}
              </div>
              <p className="m-0 mt-1 text-sm text-slate-500">Build custom OMR sheets, preview them and reuse them in tests.</p>
            </div>

            <div className="flex w-full flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center xl:w-auto xl:flex-nowrap">
              <div className="relative w-full sm:w-72 sm:min-w-0">
                <FiSearch className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                <input
                  type="text"
                  aria-label="Search template"
                  placeholder="Search template"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="h-11 w-full rounded-xl border border-white bg-white/90 pl-10 pr-10 text-sm text-slate-700 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
                {search && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setSearch("")}
                    className="absolute right-2.5 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
                  >
                    <FiX size={15} />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={goCreate}
                className={`inline-flex h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-linear-to-r from-[#1047D5] to-[#3969FE] px-5 text-sm font-semibold tracking-wide text-white shadow-lg shadow-blue-600/30 transition hover:-translate-y-0.5 hover:brightness-110 cursor-pointer ${focusRing}`}
              >
                <FiPlus size={18} /> Create template
              </button>
            </div>
          </div>
        </div>

        {renderContent()}

        {hasRows && (
          <div className="mt-6 flex flex-col items-center justify-between gap-3 sm:flex-row">
            <span className="text-xs text-slate-500">
              {from}-{from + data.record.length - 1}{data.count !== null ? ` of ${data.count}` : ""} templates
            </span>
            {totalPages > 1 && <Pagination totalPages={totalPages} currentPage={page} onPageChange={setPage} className="my-0" />}
          </div>
        )}
      </div>

      <DeleteModal
        isOpen={isDeleteModalOpen}
        onClose={() => { setIsDeleteModalOpen(false); setDeleteTarget(null); }}
        onConfirm={confirmDelete}
        title="Delete Template"
        description="Are you sure you want to delete?"
        itemName={deleteTarget?.name}
        isLoading={deleting}
        confirmText="Delete"
      />
    </div>
  );
};

export default TemplateList;