/* eslint-disable react-hooks/exhaustive-deps */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import { FiSearch, FiPlus, FiEdit2, FiTrash2, FiLayers, FiCheckCircle, FiClock, FiCalendar, FiImage, FiInbox, FiAlertCircle, FiX, FiGrid, FiList } from "react-icons/fi";
import { deleteTemplate, getLayoutData } from "../../redux/reducers/templateSlice";
import { getAllTemplate } from "../../services/api/templateService";
import CreateTemplateModal from "./CreateTemplateModel";
import Pagination from "../../components/common/Pagination";
import { toast } from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import { resetSkewSelections } from "../../redux/reducers/skewSlice";
import { renderBoxes } from "../../redux/reducers/boxSlice";
import { DeleteModal } from "../../components/common/Delete&Submit";

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";
const PAGE_SIZE = 10;
const userDatabylocal = JSON.parse(localStorage.getItem("userData") || "{}");

// Thumbnail with a graceful fallback if the image can't be loaded
const Thumb = ({ src, alt }) => {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div className="grid h-full w-full place-items-center bg-linear-to-br from-slate-100 to-slate-200 text-slate-400">
        <FiImage size={34} />
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className="h-full w-full object-cover object-top transition duration-500 group-hover:scale-[1.04] motion-reduce:transition-none"
    />
  );
};

const Template = () => {
  const [showModal, setShowModal] = useState(false);
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const [view, setView] = useState(() => localStorage.getItem("templateView") || "grid");
  const changeView = (v) => {
    setView(v);
    localStorage.setItem("templateView", v);
  };

  // One page of templates from the server: GET api/Template/List_ImeTemp?Range=<n>&pageNo=<n>
  const [pageRows, setPageRows] = useState([]);
  const [serverTotal, setServerTotal] = useState(null); // null = API did not send a total
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  // For Custom Delete Modal
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [templateToDelete, setTemplateToDelete] = useState(null);

  useEffect(() => {
    dispatch(renderBoxes({ fields: [] }));
    dispatch(resetSkewSelections());
  }, [dispatch]);

  const handleEdit = async (id) => {
    try {
      const { payload } = await dispatch(getLayoutData(id));
      toast.success(payload.message);
      const Id = payload.data.id;
      navigate(`/app/template/create-template/${Id}`);
    } catch (error) {
      console.log(error);
      toast.error("Error fetching template data");
    }
  };

  // Open Delete Confirmation Modal
  const openDeleteModal = (template) => {
    setTemplateToDelete(template);
    setIsDeleteModalOpen(true);
  };

  // Confirm and Execute Deletion
  const handleConfirmDelete = async () => {
    if (!templateToDelete) return;
    try {
      setIsDeleting(true);
      await dispatch(deleteTemplate(templateToDelete.id)).unwrap();
      setIsDeleteModalOpen(false);
      setTemplateToDelete(null);
      // deleted the last row of a page: go back one page, otherwise reload this one
      if (pageRows.length === 1 && currentPage > 1) setCurrentPage(currentPage - 1);
      else load();
    } catch (error) {
      toast.error(error?.message || "Failed to delete template");
    } finally {
      setIsDeleting(false);
    }
  };

  // Only the newest request may update the screen
  const requestId = useRef(0);
  useEffect(() => () => { requestId.current += 1; }, []);

  const readTotal = (body) => {
    for (const k of ["count", "totalCount", "totalRecords", "total"]) {
      const n = Number(body?.[k]);
      if (body?.[k] !== undefined && body?.[k] !== null && Number.isFinite(n)) return n;
    }
    return null;
  };

  const load = useCallback(async () => {
    requestId.current += 1;
    const id = requestId.current;
    setLoading(true);
    setError(null);
    try {
      const res = await getAllTemplate({ Range: PAGE_SIZE, pageNo: currentPage });
      if (id !== requestId.current) return;
      const body = res?.data;
      const raw = Array.isArray(body?.body) ? body.body : Array.isArray(body) ? body : [];
      if (raw.length > PAGE_SIZE) {
        // Server ignored Range/pageNo and sent every template: page it here so Sr. No. stays right
        setServerTotal(raw.length);
        setPageRows(raw.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE));
      } else {
        setServerTotal(readTotal(body));
        setPageRows(raw);
      }
    } catch (err) {
      if (id !== requestId.current) return;
      if (err.response?.status === 404 && err.response?.data?.message?.toLowerCase().includes("record not found")) {
        setPageRows([]);
        setServerTotal(0);
      } else {
        setError(err.response?.data?.message || err.message || "Could not load templates.");
      }
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [currentPage]);

  useEffect(() => {
    load();
  }, [load]);

  // Page no longer exists (last row of the last page deleted): step back
  useEffect(() => {
    if (!loading && !error && pageRows.length === 0 && currentPage > 1) setCurrentPage((p) => p - 1);
  }, [loading, error, pageRows.length, currentPage]);

  // Search only narrows the page on screen (the list API has no search)
  const changeSearch = (value) => {
    setSearch(value);
    setCurrentPage(1);
  };

  const startIndex = (currentPage - 1) * PAGE_SIZE;
  // Sr. No. follows the row's place in the full list (page offset + position), even while searching
  const all = useMemo(() => pageRows.map((t, i) => ({ ...t, sr: startIndex + i + 1 })), [pageRows, startIndex]);
  const totalCount = serverTotal ?? (startIndex + all.length);

  const isActive = (t) => t.jsonPath !== "";
  const activeCount = all.filter(isActive).length;

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return all;
    return all.filter((t) =>
      [t.fileName, t.discription, t.id].some((v) => String(v ?? "").toLowerCase().includes(q))
    );
  }, [all, search]);

  // Total unknown: assume a next page exists while the current page comes back full
  const totalPages = serverTotal !== null
    ? Math.max(1, Math.ceil(serverTotal / PAGE_SIZE))
    : all.length === PAGE_SIZE ? currentPage + 1 : currentPage;

  const tiles = [
    { label: "All templates", value: totalCount, icon: FiLayers, tone: "from-[#1047D5] to-[#3969FE]", soft: "bg-blue-50 text-blue-600" },
    { label: "Active", hint: "this page", value: activeCount, icon: FiCheckCircle, tone: "from-emerald-500 to-teal-500", soft: "bg-emerald-50 text-emerald-600" },
    { label: "Incomplete", hint: "this page", value: all.length - activeCount, icon: FiClock, tone: "from-amber-400 to-orange-500", soft: "bg-amber-50 text-amber-600" },
  ];

  return (
    <div className="h-full w-full overflow-y-auto bg-white pb-4 font-['outfit']">
      <style>
        {`
          @keyframes tplIn { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
          .tpl-in { animation: tplIn 0.5s cubic-bezier(0.16, 1, 0.3, 1) both; }
          @media (prefers-reduced-motion: reduce) { .tpl-in { animation: none; } }
        `}
      </style>

      <div className="mx-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_8px_30px_-12px_rgba(16,71,213,0.15)] sm:p-6">
        {/* Header band */}
        <div className="relative mb-6 overflow-hidden rounded-2xl bg-linear-to-r from-[#EEF3FF] via-white to-[#E6EEFF] p-4 ring-1 ring-inset ring-blue-100 sm:p-5">
          <span aria-hidden className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-blue-400/15 blur-2xl" />
          <span aria-hidden className="pointer-events-none absolute -bottom-20 left-1/3 h-40 w-40 rounded-full bg-indigo-400/10 blur-2xl" />

          <div className="relative flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <h2 className="m-0 text-xl font-semibold tracking-wide text-slate-900 sm:text-2xl">All Designed Templates</h2>
              <p className="m-0 mt-1 text-sm text-slate-500">Design OMR sheets once, then reuse them for every test.</p>
            </div>
            <div className="flex w-full flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center xl:w-auto xl:flex-nowrap">
              <div className="relative w-full sm:w-72 sm:min-w-0">
                <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                <input
                  type="text"
                  aria-label="Search templates"
                  className="h-11 w-full rounded-xl border border-white bg-white/90 pl-10 pr-10 text-sm text-slate-700 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  placeholder="Search template name or ID"
                  value={search}
                  onChange={(e) => changeSearch(e.target.value)}
                />
                {search && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => changeSearch("")}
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
                    className={`grid w-10 place-items-center rounded-lg transition cursor-pointer ${view === key ? "bg-blue-600 text-white" : "text-slate-500 hover:bg-slate-100"} ${focusRing}`}
                  >
                    <Icon size={17} />
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setShowModal(true)}
                className={`inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-linear-to-r from-[#1047D5] to-[#3969FE] px-5 text-sm font-semibold tracking-wide text-white shadow-lg shadow-blue-600/30 transition hover:-translate-y-0.5 hover:brightness-110 cursor-pointer ${focusRing}`}
              >
                <FiPlus size={18} /> Create template
              </button>
            </div>
          </div>
          <div className="relative mt-5 grid grid-cols-3 gap-2 sm:gap-3">
            {tiles.map(({ label, hint, value, icon: Icon, tone, soft }) => (
              <div key={label} className="relative overflow-hidden rounded-xl bg-white p-3 shadow-sm ring-1 ring-slate-100 transition hover:-translate-y-0.5 hover:shadow-md sm:p-4">
                <span aria-hidden className={`absolute inset-x-0 top-0 h-1 bg-linear-to-r ${tone}`} />
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="m-0 text-xl font-semibold leading-none text-slate-900 tabular-nums sm:text-2xl">{loading ? "-" : value}</p>
                    <p className="m-0 mt-2 text-xs font-medium text-slate-500">{label}{hint && <span className="text-slate-400"> ({hint})</span>}</p>
                  </div>
                  <span className={`hidden size-10 shrink-0 place-items-center rounded-xl sm:grid ${soft}`}>
                    <Icon size={18} />
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Error */}
        {!loading && error && (
          <div role="alert" className="mb-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            <FiAlertCircle size={16} className="shrink-0" />
            {typeof error === "string" ? error : error?.message || "Could not load templates."}
          </div>
        )}

        {/* Loading skeletons */}
        {loading && view === "list" && (
          <div className="space-y-2" role="status" aria-label="Loading templates">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-16 animate-pulse rounded-xl bg-slate-100" />
            ))}
          </div>
        )}
        {loading && view === "grid" && (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4" role="status" aria-label="Loading templates">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="overflow-hidden rounded-2xl border border-slate-100">
                <div className="h-44 animate-pulse bg-slate-100" />
                <div className="space-y-3 p-4">
                  <div className="h-4 w-2/3 animate-pulse rounded bg-slate-100" />
                  <div className="h-3 w-full animate-pulse rounded bg-slate-50" />
                  <div className="h-9 w-full animate-pulse rounded-xl bg-slate-50" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Cards / empty state */}
        {!loading && !error && (
          <>
            {visible.length > 0 ? (
              <>
                {view === "list" ? (
                  <>
                    <div className="space-y-3 md:hidden">
                      {visible.map((row) => {
                        const active = isActive(row);
                        return (
                          <article key={row.id} className="rounded-2xl border border-slate-200 bg-white p-3">
                            <div className="flex items-start gap-3">
                              <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                                <Thumb src={row.imgPath ? import.meta.env.VITE_BACKEND_URL + row.imgPath : ""} alt={`${row.fileName} thumbnail`} />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-start justify-between gap-2">
                                  <h3 className="m-0 truncate text-sm font-semibold text-slate-900" title={row.fileName}>{row.fileName}</h3>
                                  <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${active ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-amber-50 text-amber-700 ring-amber-200"}`}>
                                    <span className={`h-1.5 w-1.5 rounded-full ${active ? "bg-emerald-500" : "bg-amber-400"}`} />
                                    {active ? "Active" : "Incomplete"}
                                  </span>
                                </div>
                                <p className="m-0 text-xs text-slate-400">#{row.sr} · ID {row.id} · {row.createAt}</p>
                                <p className="m-0 mt-1 line-clamp-2 text-xs text-slate-500">{row.discription || "No description added."}</p>
                              </div>
                            </div>
                            <div className="mt-3 flex items-center gap-2 border-t border-slate-100 pt-3">
                              <button
                                type="button"
                                onClick={() => handleEdit(row.id)}
                                className={`inline-flex h-9 flex-1 items-center justify-center gap-2 rounded-lg text-xs font-semibold text-white cursor-pointer ${active ? "bg-blue-600" : "bg-orange-500"} ${focusRing}`}
                              >
                                <FiEdit2 size={14} /> {active ? "Edit" : "Finish setup"}
                              </button>
                              <button
                                type="button"
                                onClick={() => openDeleteModal(row)}
                                aria-label={`Delete ${row.fileName}`}
                                className={`grid size-9 shrink-0 place-items-center rounded-lg border border-rose-100 bg-rose-50/60 text-rose-500 cursor-pointer ${focusRing}`}
                              >
                                <FiTrash2 size={15} />
                              </button>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                    <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 md:block">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                          <tr>
                            <th className="w-20 whitespace-nowrap px-4 py-3 text-center font-semibold">Sr.</th>
                            <th className="px-4 py-3 text-center font-semibold">Template</th>
                            <th className="hidden px-4 py-3 text-center font-semibold xl:table-cell">Description</th>
                            <th className="px-4 py-3 text-center font-semibold">Status</th>
                            <th className="px-4 py-3 text-center font-semibold">Updated</th>
                            <th className="px-4 py-3 text-center font-semibold">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {visible.map((row) => {
                            const active = isActive(row);
                            return (
                              <tr key={row.id} className="transition hover:bg-slate-50/70">
                                <td className="relative px-4 py-3 text-center font-medium text-slate-400">
                                  <span aria-hidden className={`absolute inset-y-0 left-0 w-1.5 ${active ? "bg-emerald-500" : "bg-amber-400"}`} />
                                  {row.sr}
                                </td>
                                <td className="px-4 py-3">
                                  <div className="flex items-center justify-center gap-3">
                                    <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                                      <Thumb src={row.imgPath ? import.meta.env.VITE_BACKEND_URL + row.imgPath : ""} alt={`${row.fileName} thumbnail`} />
                                    </div>
                                    <div className="min-w-0">
                                      <div className="max-w-40 truncate font-semibold text-slate-900 xl:max-w-60" title={row.fileName}>{row.fileName}</div>
                                      <div className="text-xs text-slate-400">{row.empEmail}</div>
                                    </div>
                                  </div>
                                </td>
                                <td className="hidden max-w-xs px-4 py-3 text-center text-slate-500 xl:table-cell">
                                  <span className="line-clamp-2">{row.discription || "No description added."}</span>
                                </td>
                                <td className="px-4 py-3 text-center">
                                  <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${active ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-amber-50 text-amber-700 ring-amber-200"}`}>
                                    <span className={`h-1.5 w-1.5 rounded-full ${active ? "bg-emerald-500" : "bg-amber-400"}`} />
                                    {active ? "Active" : "Incomplete"}
                                  </span>
                                </td>
                                <td className="whitespace-nowrap px-4 py-3 text-center text-slate-500">{row.createAt}</td>
                                <td className="px-4 py-3">
                                  <div className="flex justify-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => handleEdit(row.id)}
                                      className={`inline-flex h-9 items-center gap-2 rounded-lg px-3 text-xs font-semibold text-white transition hover:brightness-110 cursor-pointer ${active ? "bg-blue-600" : "bg-orange-500"} ${focusRing}`}
                                    >
                                      <FiEdit2 size={14} /> {active ? "Edit" : "Finish setup"}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => openDeleteModal(row)}
                                      aria-label={`Delete ${row.fileName}`}
                                      title="Delete"
                                      className={`grid size-9 place-items-center rounded-lg border border-rose-100 bg-rose-50/60 text-rose-500 transition hover:bg-rose-100 cursor-pointer ${focusRing}`}
                                    >
                                      <FiTrash2 size={15} />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </>
                ) : (
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                    {visible.map((row, i) => {
                      const active = isActive(row);
                      return (
                        <article
                          key={row.id}
                          style={{ animationDelay: `${Math.min(i, 11) * 55}ms` }}
                          className="tpl-in group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:-translate-y-1 hover:border-blue-200 hover:shadow-[0_16px_32px_-14px_rgba(16,71,213,0.35)]"
                        >
                          {/* Thumbnail */}
                          <div className="relative h-44 overflow-hidden bg-slate-100">
                            <Thumb src={row.imgPath ? import.meta.env.VITE_BACKEND_URL + row.imgPath : ""} alt={`${row.fileName} thumbnail`} />
                            <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-linear-to-t from-slate-900/35 to-transparent" />
                            <span
                              className={`absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold shadow-sm ring-1 ring-inset backdrop-blur ${active
                                ? "bg-emerald-50/95 text-emerald-700 ring-emerald-200"
                                : "bg-amber-50/95 text-amber-700 ring-amber-200"
                                }`}
                            >
                              <span className={`h-1.5 w-1.5 rounded-full ${active ? "bg-emerald-500" : "bg-amber-400"}`} />
                              {active ? "Active" : "Incomplete"}
                            </span>

                            <span className="absolute bottom-3 left-3 rounded-md bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-slate-700 backdrop-blur">
                              #{row.sr} · ID {row.id}
                            </span>
                          </div>
                          {/* Body */}
                          <div className="flex flex-1 flex-col p-4">
                            <h3 className="m-0 truncate text-base font-semibold text-slate-900" title={row.fileName}>
                              {row.fileName}
                            </h3>

                            {userDatabylocal.role === "superadmin" && <div className="mt-1 flex justify-between space-y-0.5">
                              {row.role && (
                                <p className="m-0 text-xs font-medium text-blue-600 capitalize">
                                  Role: {row.role}
                                </p>
                              )}

                              {row.empEmail && (
                                <p className="m-0 truncate text-xs text-slate-500" title={row.empEmail}>
                                  {row.empEmail}
                                </p>
                              )}
                            </div>}

                            <p className="m-0 mt-1.5 line-clamp-2 min-h-10 text-sm leading-5 text-slate-500">
                              {row.discription || "No description added."}
                            </p>

                            <p className="m-0 mt-3 flex items-center gap-1.5 text-xs text-slate-400">
                              <FiCalendar size={13} /> Updated {row.createAt}
                            </p>

                            <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-4">
                              <button
                                type="button"
                                onClick={() => handleEdit(row.id)}
                                className={`inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl text-sm font-semibold text-white shadow-sm transition hover:brightness-110 cursor-pointer ${active
                                  ? "bg-linear-to-r from-[#1047D5] to-[#3969FE] shadow-blue-600/25"
                                  : "bg-linear-to-r from-amber-500 to-orange-500 shadow-amber-500/25"
                                  } ${focusRing}`}
                              >
                                <FiEdit2 size={15} /> {active ? "Update template" : "Finish setup"}
                              </button>
                              <button
                                type="button"
                                onClick={() => openDeleteModal(row)}
                                aria-label={`Delete ${row.fileName}`}
                                title="Delete"
                                className={`grid size-10 shrink-0 place-items-center rounded-xl border border-rose-100 bg-rose-50/60 text-rose-500 transition hover:bg-rose-100 hover:text-rose-600 cursor-pointer ${focusRing}`}
                              >
                                <FiTrash2 size={16} />
                              </button>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}

                {/* Pagination component matching UserManagement */}
                <div className="mt-6 flex flex-col items-center justify-between gap-3 sm:flex-row">
                  <span className="text-xs text-slate-500">
                    {search
                      ? `${visible.length} of ${all.length} on this page match`
                      : `Showing ${startIndex + 1}-${startIndex + all.length}${serverTotal !== null ? ` of ${serverTotal}` : ""} templates`}
                  </span>
                  {totalPages > 1 && (
                    <Pagination totalPages={totalPages} currentPage={currentPage} onPageChange={setCurrentPage} className="my-0" />
                  )}
                </div>
              </>
            ) : all.length > 0 && search ? (
              <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-slate-200 px-4 py-14 text-center">
                <span className="grid h-12 w-12 place-items-center rounded-full bg-slate-100 text-slate-400">
                  <FiInbox size={22} />
                </span>
                <div>
                  <p className="m-0 text-sm font-semibold text-slate-700">No matching templates</p>
                  <p className="m-0 mt-1 text-sm text-slate-400">Try a different name or ID.</p>
                </div>
                <button
                  type="button"
                  onClick={() => changeSearch("")}
                  className="rounded-lg border border-blue-600 px-4 py-2 text-xs font-semibold text-blue-600 transition hover:bg-blue-50 cursor-pointer"
                >
                  Clear search
                </button>
              </div>
            ) : (
              <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-[#d9e0ec] bg-linear-to-b from-[#fafbff] to-white px-4 py-12 text-center">
                <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-[#EAF0FF]">
                  <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 100 100" fill="none" aria-hidden="true">
                    <rect x="22" y="10" width="56" height="76" rx="7" fill="#EFF4FF" stroke="#3969FE" strokeWidth="2.5" />
                    <path d="M35 25H65" stroke="#3969FE" strokeWidth="3" strokeLinecap="round" />
                    <path d="M35 33H58" stroke="#A8C2FF" strokeWidth="2.5" strokeLinecap="round" />
                    <circle cx="73" cy="76" r="16" fill="#3969FE" />
                    <path d="M73 69V83M66 76H80" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
                  </svg>
                </div>
                <h3 className="mb-2 text-lg font-semibold text-slate-800">No templates found</h3>
                <p className="mb-5 max-w-md text-sm leading-6 text-slate-500">
                  You haven't created any templates yet. Create your first template to get started.
                </p>
                <button
                  type="button"
                  onClick={() => setShowModal(true)}
                  className={`inline-flex items-center gap-2 rounded-xl bg-linear-to-r from-[#1047D5] to-[#3969FE] px-5 py-2.5 text-sm font-semibold tracking-wide text-white shadow-lg shadow-blue-600/30 transition hover:brightness-110 cursor-pointer ${focusRing}`}
                >
                  <FiPlus size={18} /> Create template
                </button>
              </div>
            )}
          </>
        )}
      </div>

      <CreateTemplateModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        onCreated={load}
      />

      {/* Custom Delete Confirmation Modal */}
      <DeleteModal
        isOpen={isDeleteModalOpen}
        onClose={() => !isDeleting && setIsDeleteModalOpen(false)}
        onConfirm={handleConfirmDelete}
        title="Delete Template?"
        description="Are you sure you want to delete"
        itemName={templateToDelete?.fileName}
        isLoading={isDeleting}
        confirmText="Yes, delete it!"
        cancelText="Cancel"
      />
    </div>
  );
};

export default Template;