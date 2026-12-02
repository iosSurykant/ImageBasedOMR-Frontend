import { useEffect, useMemo, useState } from "react";
import {
  FiTrash2, FiX, FiFileText, FiDownload, FiSearch, FiEye, FiLayers, FiUsers,
  FiGrid, FiCalendar, FiInbox,
} from "react-icons/fi";
import { toast } from "react-hot-toast";

import {
  deleteDBRecords,
  downloadDBRecordFile,
  getDBRecords,
} from "../../services/api/Result&Record";
import { fetchAllUsers } from "../../services/api/userService";
import { DeleteModal } from "../../components/common/Delete&Submit";
import Pagination from "../../components/common/Pagination";

const PAGE_SIZE = 10; // rows per page (list)
const MODAL_PAGE_SIZE = 10; // rows per page (view modal)

const GRID = "lg:grid-cols-[3rem_minmax(0,2fr)_minmax(0,1.3fr)_minmax(0,2fr)_6rem_9rem]";

// "Tem_1052_$32484$_Folder_Name_29-09-2026-15:19:07" -> parts
const parseName = (n = "") => {
  const m = String(n).match(/^Tem_(.+?)_\$(.+?)\$_(.*)_(\d{2}-\d{2}-\d{4}-\d{2}:\d{2}:\d{2})$/);
  return m ? { userId: m[1], templateId: m[2], folderName: m[3], dateTime: m[4] } : {};
};

// "29-09-2026-15:19:07" -> "29 Sep 2026, 03:19 PM"
const fmtDate = (v) => {
  const m = /^(\d\d)-(\d\d)-(\d{4})-(\d\d):(\d\d)/.exec(v || "");
  if (!m) return v || "-";
  return new Date(m[3], m[2] - 1, m[1], m[4], m[5])
    .toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: true })
    .replace(/am|pm/, (s) => s.toUpperCase());
};

const userKey = (u) => String(u?.empId ?? u?.EmpId ?? u?.id ?? "");

const pill = (v) => {
  const s = String(v).toLowerCase();
  if (/(complete|success|done|pass|scanned|ok)/.test(s)) return "bg-emerald-50 text-emerald-700 ring-emerald-200";
  if (/(pending|process|wait|review)/.test(s)) return "bg-amber-50 text-amber-700 ring-amber-200";
  if (/(fail|error|reject|invalid)/.test(s)) return "bg-rose-50 text-rose-600 ring-rose-200";
  return "bg-slate-100 text-slate-500 ring-slate-200";
};

const initials = (s = "") => String(s).trim().slice(0, 2).toUpperCase() || "?";

const TILE_COLORS = [
  "from-[#1047D5] to-[#3969FE]",
  "from-emerald-400 to-teal-600",
  "from-indigo-400 to-violet-600",
  "from-amber-300 to-orange-500",
  "from-sky-400 to-blue-600",
];
const tileFor = (s = "") => TILE_COLORS[[...String(s)].reduce((a, c) => a + c.charCodeAt(0), 0) % TILE_COLORS.length];

const Actions = ({ onView, onDelete }) => (
  <div className="flex items-center justify-end gap-2">
    <button
      type="button"
      onClick={onView}
      className="inline-flex items-center gap-1.5 rounded-lg bg-linear-to-r from-[#1047D5] to-[#3969FE] px-4 py-2 text-xs font-semibold tracking-wide text-white shadow-sm shadow-blue-600/20 transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 cursor-pointer"
    >
      <FiEye size={14} /> View
    </button>
    <button
      type="button"
      aria-label="Delete record"
      onClick={onDelete}
      className="grid h-8 w-8 place-items-center rounded-lg text-rose-500 transition hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-2 focus-visible:outline-rose-400 cursor-pointer"
    >
      <FiTrash2 size={17} />
    </button>
  </div>
);

const cell = (key, v) => {
  if (v === null || v === undefined || v === "") return "-";
  if (/status/i.test(key)) {
    return (
      <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${pill(v)}`}>
        {String(v)}
      </span>
    );
  }
  return typeof v === "object" ? JSON.stringify(v) : String(v);
};

export default function ScannedList() {
  const [scaned, setScaned] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [openRow, setOpenRow] = useState(null);
  const [rows, setRows] = useState([]);
  const [modalPage, setModalPage] = useState(1);
  const [modalHasMore, setModalHasMore] = useState(false);
  const [recordLoading, setRecordLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  // Delete modal state
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [recordToDelete, setRecordToDelete] = useState(null);

  const userData = JSON.parse(localStorage.getItem("userData") || "{}");
  const empId = userData?.empid;
  const referenceId = userData?.referenceId ?? "";

  const fetchUsers = async () => {
    const all = [], seen = new Set();
    try {
      for (let p = 1; p <= 30; p++) {
        const res = await fetchAllUsers(p, "", "", "", referenceId);
        const list = res?.result || res?.data?.result || (Array.isArray(res?.data) ? res.data : []);
        if (!Array.isArray(list) || !list.length) break;
        const fresh = list.filter((u) => userKey(u) && !seen.has(userKey(u)));
        fresh.forEach((u) => { seen.add(userKey(u)); all.push(u); });
        if (list.length < 7 || !fresh.length) break;
      }
    } catch (e) {
      console.error("Could not load users:", e);
    }
    setUsers(all);
    return all;
  };

  const fetchRecords = async (usersData = users) => {
    try {
      setLoading(true);
      const res = await getDBRecords({
        fileName: "",
        doesDownload: false,
        pageNo: 1,
        records: 1000,
      });
      const result = res?.data?.queryResult || [];

      const userMap = {};
      usersData.forEach((u) => (userMap[userKey(u)] = u));
      if (empId && !userMap[String(empId)])
        userMap[String(empId)] = {
          empName: userData?.empName ?? userData?.name ?? userData?.userName,
          empEmail: userData?.empEmail ?? userData?.email,
          role: userData?.role,
        };

      const list = result.map((item) => {
        const fileName = item.fileName || item.TABLE_NAME || "";
        const p = parseName(fileName);
        const userId = String(item.userId || p.userId || "-").replace(/^Tem_/i, "").trim();
        const u = userMap[userId] || {};
        return {
          fileName: fileName || "-",
          folderName: item.folderName ?? p.folderName ?? "-",
          templateId: String(item.templateId ?? p.templateId ?? "-"),
          dateTime: fmtDate(item.dateTime ?? item.date ?? p.dateTime),
          userId,
          username: u.empName ?? u.name ?? "-",
          useremail: u.empEmail ?? u.email ?? "-",
          userrole: u.role ?? "-",
        };
      });
      setScaned(list);
    } catch (e) {
      console.error(e);
      toast.error("Could not load the records");
      setScaned([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    (async () => fetchRecords(await fetchUsers()))();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!openRow) return undefined;
    const onKey = (e) => e.key === "Escape" && setOpenRow(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openRow]);

  const loadModalPage = async (row, nextPage = 1) => {
    setRecordLoading(true);
    try {
      const res = await getDBRecords({
        fileName: row.fileName,
        doesDownload: false,
        pageNo: nextPage,
        records: MODAL_PAGE_SIZE,
      });
      const data = res?.data?.queryResult || [];
      const totalFromApi = res?.data?.totalRecords ?? res?.data?.totalCount;
      setRows(data);
      setModalPage(nextPage);
      if (typeof totalFromApi === "number") {
        setModalHasMore(nextPage * MODAL_PAGE_SIZE < totalFromApi);
      } else {
        setModalHasMore(data.length === MODAL_PAGE_SIZE);
      }
    } catch (e) {
      console.error(e);
      toast.error("Could not open this record");
      if (nextPage === 1) setOpenRow(null);
    } finally {
      setRecordLoading(false);
    }
  };

  const handleOpen = async (row) => {
    setOpenRow(row);
    setRows([]);
    setModalPage(1);
    setModalHasMore(false);
    await loadModalPage(row, 1);
  };

  const openDeleteModal = (row) => {
    setRecordToDelete(row);
    setIsDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!recordToDelete) return;
    try {
      setIsDeleting(true);
      await deleteDBRecords(recordToDelete.fileName);
      await fetchRecords();
      toast.success("Record deleted successfully.");
      setIsDeleteModalOpen(false);
      setRecordToDelete(null);
    } catch (e) {
      console.error(e);
      toast.error("Failed to delete record.");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleServerDownload = async () => {
    if (!openRow?.fileName) return toast.error("No record selected");
    try {
      setDownloading(true);
      await downloadDBRecordFile(openRow.fileName);
      toast.success("Download started");
    } catch (e) {
      console.error(e);
      toast.error("Failed to download file");
    } finally {
      setDownloading(false);
    }
  };

  const recordCols = rows[0] ? Object.keys(rows[0]) : [];

  // Client-side search by test name (and user name for admins/moderators/operators)
  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return scaned;
    return scaned.filter((r) =>
      [r.folderName, r.username, r.useremail].some((v) => String(v).toLowerCase().includes(q))
    );
  }, [scaned, search]);

  // Pagination (client side): slice the filtered list
  const totalPages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const first = (currentPage - 1) * PAGE_SIZE;
  const pageRows = visible.slice(first, first + PAGE_SIZE);

  const stats = [
    { label: "Scanned records", value: scaned.length, icon: FiLayers, tone: "from-[#1047D5] to-[#3969FE]", soft: "bg-blue-50 text-blue-600" },
    { label: "Templates used", value: new Set(scaned.map((r) => r.templateId)).size, icon: FiGrid, tone: "from-emerald-500 to-teal-500", soft: "bg-emerald-50 text-emerald-600" },
    { label: "Users who scanned", value: new Set(scaned.map((r) => r.userId)).size, icon: FiUsers, tone: "from-indigo-500 to-blue-500", soft: "bg-indigo-50 text-indigo-600" },
  ];

  const recordCount = (n) => `${n} ${n === 1 ? "record" : "records"}`;

  return (
    <div className="font-['outfit']">
      <style>
        {`
          @keyframes rowIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
          .row-in { animation: rowIn 0.45s cubic-bezier(0.16, 1, 0.3, 1) both; }
          @keyframes dialogIn { from { opacity: 0; transform: scale(0.96) translateY(12px); } to { opacity: 1; transform: scale(1) translateY(0); } }
          .dialog-in { animation: dialogIn 0.35s cubic-bezier(0.16, 1, 0.3, 1) both; }
          @media (prefers-reduced-motion: reduce) { .row-in, .dialog-in { animation: none; } }
        `}
      </style>

      <div className="w-full rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-[0_8px_30px_-12px_rgba(16,71,213,0.15)]">
        {/* Header band */}
        <div className="relative mb-5 overflow-hidden rounded-2xl bg-linear-to-r from-[#EEF3FF] via-white to-[#E6EEFF] p-5 ring-1 ring-inset ring-blue-100">
          <span aria-hidden className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-blue-400/15 blur-2xl" />
          <span aria-hidden className="pointer-events-none absolute -bottom-20 left-1/3 h-40 w-40 rounded-full bg-indigo-400/10 blur-2xl" />

          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="m-0 text-2xl font-semibold tracking-wide text-slate-900">Scanned List</h3>
              <p className="m-0 mt-1 text-sm text-slate-500">Open a scan to review its data, or delete it.</p>
            </div>

            <div className="relative w-full sm:w-72">
              <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input
                type="text"
                aria-label="Search scanned records"
                className="h-11 w-full rounded-xl border border-white bg-white/90 pl-10 pr-4 text-sm text-slate-700 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                placeholder="Search test or user"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              />
            </div>
          </div>

          <div className="relative mt-5 grid grid-cols-2 gap-3 lg:grid-cols-3">
            {stats.map(({ label, value, icon: Icon, soft, tone }) => (
              <div key={label} className="relative overflow-hidden rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-100 transition hover:-translate-y-0.5 hover:shadow-md">
                <span aria-hidden className={`absolute inset-x-0 top-0 h-1 bg-linear-to-r ${tone}`} />
                <div className="flex items-center justify-between">
                  <div>
                    <p className="m-0 text-2xl font-semibold leading-none text-slate-900">{loading ? "-" : value}</p>
                    <p className="m-0 mt-2 text-xs font-medium text-slate-500">{label}</p>
                  </div>
                  <span className={`grid h-10 w-10 place-items-center rounded-xl ${soft}`}>
                    <Icon size={18} />
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Column labels (desktop) */}
        {!loading && visible.length > 0 && (
          <div className={`hidden lg:grid ${GRID} gap-4 rounded-xl bg-[#F1F4FC] py-3 pl-6 pr-4 text-[13px] font-semibold tracking-wide text-slate-600`}>
            <span>Sr</span>
            <span>Test Name</span>
            <span>Date & Time</span>
            <span>User</span>
            <span>Role</span>
            <span className="text-right">Action</span>
          </div>
        )}

        {/* Rows */}
        <div className="mt-3 space-y-2.5">
          {loading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-[76px] animate-pulse rounded-xl border border-slate-100 bg-slate-50" />
            ))
          ) : visible.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-slate-200 py-14 text-center">
              <span className="grid h-12 w-12 place-items-center rounded-full bg-slate-100 text-slate-400">
                <FiInbox size={22} />
              </span>
              <div>
                <p className="m-0 text-sm font-semibold text-slate-700">No records found</p>
                <p className="m-0 mt-1 text-sm text-slate-400">
                  {search ? "Try a different name." : "Scanned tests will show up here."}
                </p>
              </div>
            </div>
          ) : (
            pageRows.map((r, i) => {
              const [datePart, timePart] = String(r.dateTime).split(", ");
              return (
                <div
                  key={r.fileName || i}
                  style={{ animationDelay: `${Math.min(i, 10) * 55}ms` }}
                  className={`row-in group relative grid grid-cols-1 items-center gap-3 overflow-hidden rounded-xl border border-slate-200 bg-white py-4 pl-6 pr-4 transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-[0_10px_24px_-10px_rgba(16,71,213,0.28)] lg:gap-4 ${GRID}`}
                >
                  <span aria-hidden className="absolute inset-y-0 left-0 w-1.5 bg-linear-to-b from-[#1047D5] to-[#3969FE]" />
                  <span className="hidden text-sm font-medium text-slate-400 lg:block">{first + i + 1}</span>

                  {/* Test name */}
                  <div className="flex min-w-0 items-center gap-3">
                    <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-linear-to-br text-sm font-semibold text-white shadow-sm ${tileFor(r.folderName)}`}>
                      {initials(r.folderName)}
                    </span>
                    <div className="min-w-0">
                      <p className="m-0 truncate text-[15px] font-semibold text-slate-900" title={r.folderName}>
                        <span className="mr-2 text-xs font-medium text-slate-400 lg:hidden">#{first + i + 1}</span>
                        {r.folderName}
                      </p>
                      <p className="m-0 mt-0.5 text-xs text-slate-400">Template code: {r.templateId}</p>
                    </div>
                  </div>
                  {/* Date */}
                  <div className="flex items-center gap-2.5">
                    <span className="hidden h-8 w-8 shrink-0 place-items-center rounded-lg bg-blue-50 text-blue-600 sm:grid">
                      <FiCalendar size={15} />
                    </span>
                    <div>
                      <p className="m-0 text-sm font-medium text-slate-700">{datePart}</p>
                      {timePart && <p className="m-0 mt-0.5 text-xs text-slate-400">{timePart}</p>}
                    </div>
                  </div>

                  {/* User + role */}
                  <>
                    <div className="flex min-w-0 items-center gap-2.5 rounded-lg bg-slate-50 px-3 py-2 lg:bg-transparent lg:p-0">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-linear-to-br from-slate-200 to-slate-300 text-xs font-semibold text-slate-600">
                        {initials(r.username)}
                      </span>
                      <div className="min-w-0">
                        <p className="m-0 truncate text-sm font-medium text-slate-800" title={r.username}>{r.username}</p>
                        <p className="m-0 mt-0.5 truncate text-xs text-slate-400" title={r.useremail}>{r.useremail}</p>
                      </div>
                    </div>
                    <div>
                      <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium capitalize ring-1 ring-inset ${
                        String(r.userrole).toLowerCase() === "admin"
                          ? "bg-indigo-50 text-indigo-700 ring-indigo-200"
                          : "bg-slate-100 text-slate-600 ring-slate-200"
                      }`}>
                        {r.userrole}
                      </span>
                    </div>
                  </>

                  <div className="border-t border-slate-100 pt-3 lg:border-0 lg:pt-0">
                    <Actions onView={() => handleOpen(r)} onDelete={() => openDeleteModal(r)} />
                  </div>
                </div>
              );
            })
          )}
        </div>

        {!loading && visible.length > 0 && (
          <div className="mt-5 flex flex-col items-center justify-between gap-3 sm:flex-row">
            <span className="text-xs text-slate-400">
              Showing {first + 1}-{first + pageRows.length} of {recordCount(visible.length)}
              {search && ` (filtered from ${scaned.length})`}
            </span>
            {totalPages > 1 && (
              <Pagination totalPages={totalPages} currentPage={currentPage} onPageChange={setPage} className="my-0" />
            )}
          </div>
        )}
      </div>

      {/* View dialog */}
      {openRow && (
        <>
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px]" onClick={() => setOpenRow(null)} />
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4" role="dialog" aria-modal="true" aria-label="Test scanned data" onClick={() => setOpenRow(null)}>
            <div className="dialog-in relative my-auto w-[calc(100%-32px)] max-w-4xl overflow-hidden rounded-2xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
              {/* Dialog header */}
              <div className="relative flex items-center justify-between gap-3 bg-linear-to-r from-[#EEF3FF] via-white to-[#E6EEFF] px-6 py-5 ring-1 ring-inset ring-blue-100">
                <div className="flex min-w-0 items-center gap-3.5">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-linear-to-br from-[#1047D5] to-[#3969FE] text-white shadow-md shadow-blue-600/25">
                    <FiFileText size={20} />
                  </span>
                  <div className="min-w-0">
                    <h4 className="m-0 text-xl font-semibold tracking-wide text-slate-900">Test scanned data</h4>
                    <p className="m-0 mt-0.5 truncate text-xs text-slate-500">Folder: {openRow.folderName}</p>
                  </div>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    onClick={handleServerDownload}
                    disabled={recordLoading || downloading}
                    className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 transition hover:border-blue-500 hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                  >
                    <FiDownload size={15} /> {downloading ? "Downloading..." : "Download"}
                  </button>
                  <button
                    type="button"
                    aria-label="Close"
                    onClick={() => setOpenRow(null)}
                    className="grid h-9 w-9 place-items-center rounded-lg bg-white text-slate-600 ring-1 ring-slate-200 transition hover:bg-slate-100 cursor-pointer"
                  >
                    <FiX size={18} />
                  </button>
                </div>
              </div>

              <div className="p-5">
                {recordLoading ? (
                  <div className="space-y-2.5">
                    {Array.from({ length: 4 }).map((_, i) => (
                      <div key={i} className="h-11 animate-pulse rounded-lg bg-slate-50" />
                    ))}
                  </div>
                ) : !rows.length ? (
                  <div className="py-16 text-center text-sm text-slate-400">No data found in this record.</div>
                ) : (
                  <>
                    <div className="max-h-[60vh] overflow-auto rounded-xl border border-slate-200">
                      <table className="w-full border-separate border-spacing-0">
                        <thead className="sticky top-0 z-10">
                          <tr>
                            {recordCols.map((k) => (
                              <th key={k} className="whitespace-nowrap border-b border-slate-200 bg-[#F1F4FC] px-3.5 py-3 text-left text-[13px] font-semibold tracking-wide text-slate-600">{k}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {rows.map((r, i) => (
                            <tr key={i} className="odd:bg-white even:bg-slate-50/60 hover:bg-blue-50/50">
                              {recordCols.map((k) => (
                                <td
                                  key={k}
                                  className={`whitespace-nowrap border-b border-slate-100 px-3.5 py-3 text-sm ${
                                    /^user ?name$/i.test(k) ? "font-semibold text-slate-900" : /(time|date)/i.test(k) ? "text-slate-400" : "text-slate-700"
                                  }`}
                                >
                                  {cell(k, r[k])}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {(modalPage > 1 || modalHasMore) && (
                      <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
                        <span>Page {modalPage}</span>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={modalPage <= 1 || recordLoading}
                            onClick={() => loadModalPage(openRow, modalPage - 1)}
                            className="rounded-lg border border-slate-200 px-3 py-1.5 font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                          >
                            Previous
                          </button>
                          <button
                            type="button"
                            disabled={!modalHasMore || recordLoading}
                            onClick={() => loadModalPage(openRow, modalPage + 1)}
                            className="rounded-lg border border-slate-200 px-3 py-1.5 font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                          >
                            Next
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </>
      )}

      <DeleteModal
        isOpen={isDeleteModalOpen}
        onClose={() => !isDeleting && setIsDeleteModalOpen(false)}
        onConfirm={handleConfirmDelete}
        title="Delete record?"
        description="Are you sure you want to delete"
        itemName={recordToDelete?.folderName || recordToDelete?.fileName}
        isLoading={isDeleting}
        confirmText="Yes, delete it!"
        cancelText="Cancel"
      />
    </div>
  );
}