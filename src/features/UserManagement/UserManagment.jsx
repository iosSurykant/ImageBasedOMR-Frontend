import { useEffect, useRef, useState } from "react";
import { FiSearch, FiRefreshCw, FiEdit2, FiTrash2, FiChevronDown, FiUsers, FiCheckCircle, FiMinusCircle, FiCalendar, FiPhone, FiInbox, FiX, FiEye } from "react-icons/fi";
import { useDispatch, useSelector } from "react-redux";
import { getAllUsers, deleteUser } from "../../redux/reducers/UserManagementSlice";
import { fetchAllUsers } from "../../services/api/userService";
import CreateUserForm from "./CreateUserForm";
import Pagination from "../../components/common/Pagination";
import { DeleteModal } from "../../components/common/Delete&Submit";
import axiosApi from "../../Interceptor/axios";
import { toast } from "react-hot-toast";
import { createPortal } from "react-dom";

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";

// Rows per page of the GetList API (the list shows 7 users at a time).
const PAGE_SIZE = 5;
const range = PAGE_SIZE;

// Table layout from xl; cards below that. Flexible widths prevent the user column from taking up too much width.
const GRID = "xl:grid-cols-[3rem_minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,1fr)_6.5rem]";

const ROLE_STYLES = {
  admin: "bg-blue-50 text-blue-700 ring-blue-200",
  operator: "bg-violet-50 text-violet-700 ring-violet-200",
  moderator: "bg-cyan-50 text-cyan-700 ring-cyan-200",
};
const roleClass = (role) =>
  `inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium capitalize ring-1 ring-inset ${ROLE_STYLES[String(role).toLowerCase()] || "bg-slate-50 text-slate-600 ring-slate-200"
  }`;

const TILE_COLORS = [
  "from-[#1047D5] to-[#3969FE]",
  "from-emerald-400 to-teal-600",
  "from-indigo-400 to-violet-600",
  "from-amber-300 to-orange-500",
  "from-sky-400 to-blue-600",
];
const tileFor = (s = "") => TILE_COLORS[[...String(s)].reduce((a, c) => a + c.charCodeAt(0), 0) % TILE_COLORS.length];
const initials = (s = "") => String(s).trim().slice(0, 2).toUpperCase() || "?";

const StatusPill = ({ on }) => (
  <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${on ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-slate-100 text-slate-600 ring-slate-200"}`}  >
    <span className={`h-1.5 w-1.5 rounded-full ${on ? "bg-emerald-500" : "bg-slate-400"}`} />
    {on ? "Active" : "Inactive"}
  </span>
);

const selectClass =  "h-11 w-full cursor-pointer appearance-none rounded-xl border border-white bg-white/90 pl-3.5 pr-10 text-sm text-slate-700 shadow-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

export default function UserManagment() {
  const [createModal, setCreateModal] = useState(false);
  const [statusFilter, setStatusFilter] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [userId, setUserId] = useState("");
  const [activeDropdown, setActiveDropdown] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [counts, setCounts] = useState(null);
  const [statsTick, setStatsTick] = useState(0);
  const statsRequest = useRef(0);

  // States for Admin Records Modal
  const [adminRecModal, setAdminRecModal] = useState(false);
  const [adminRecLoading, setAdminRecLoading] = useState(false);
  const [adminRecUsers, setAdminRecUsers] = useState([]);
  const [selectedAdminRow, setSelectedAdminRow] = useState(null);

  const userData = useSelector((state) => state.UserData?.allUsers);
  const refreshUsers = useSelector((state) => state.UserData?.refreshUsers);
  const usersState = useSelector((state) => state.UserData);
  const dispatch = useDispatch();

  const fromApi = (...names) => {
    const hit = names.map((n) => usersState?.[n]).find((v) => v !== undefined && v !== null && v !== "" && !Number.isNaN(Number(v)));
    return hit === undefined ? undefined : Number(hit);
  };

  const userDatabylocal = JSON.parse(localStorage.getItem("userData") || "{}");
  const referenceId = userDatabylocal?.referenceId;
  const userRole = String(userDatabylocal?.role || userDatabylocal?.userType || userDatabylocal?.empRole || "").toLowerCase();
  const isSuperAdmin = userRole === "superadmin" || userRole === "super-admin" || userRole === "super admin";

  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const timeout = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 500);

    return () => clearTimeout(timeout);
  }, [searchQuery]);

  useEffect(() => {
    dispatch(getAllUsers({ currentPage, statusFilter, roleFilter, debouncedSearchQuery, referenceId, range }));
  }, [currentPage, dispatch, statusFilter, roleFilter, debouncedSearchQuery, refreshUsers, referenceId]);

  useEffect(() => {
    statsRequest.current += 1;
    const id = statsRequest.current;
    const countFor = async (status) => {
      const res = await fetchAllUsers(1, status, roleFilter, debouncedSearchQuery, referenceId, range);
      const n = Number(res?.userCount ?? res?.data?.userCount);
      if (Number.isFinite(n)) return n;
      const list = res?.result || res?.data?.result;
      return Array.isArray(list) ? list.length : 0;
    };

    Promise.all([countFor(""), countFor("true"), countFor("false")])
      .then(([total, active, inactive]) => {
        if (id === statsRequest.current) setCounts({ total, active, inactive });
      })
      .catch((e) => {
        console.error("Could not load user counts", e);
        if (id === statsRequest.current) setCounts(null);
      });
  }, [roleFilter, debouncedSearchQuery, refreshUsers, referenceId, statsTick]);

  const handleReset = () => {
    setSearchQuery("");
    setDebouncedSearchQuery("");
    setRoleFilter("");
    setStatusFilter("");
    setActiveDropdown(null);
    setCurrentPage(1);
  };

  const handleDeleteClick = (user) => {
    setSelectedUser(user);
    setIsDeleteOpen(true);
  };

  const handleConfirmDelete = async () => {
    setIsDeleting(true);
    try {
      await dispatch(deleteUser(selectedUser?.empId)).unwrap();
      dispatch(getAllUsers({ currentPage, statusFilter, roleFilter, debouncedSearchQuery, referenceId }));
      setIsDeleteOpen(false);
      setSelectedUser(null);
      setStatsTick((t) => t + 1);
    } catch (error) {
      console.error("Failed to delete", error);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleEdit = (id) => {
    setCreateModal(true);
    setUserId(id);
  };

  const handleViewAdminRec = async (user) => {
    setSelectedAdminRow(user);
    setAdminRecModal(true);
    setAdminRecLoading(true);
    setAdminRecUsers([]);
    try {
      const refId = user.referenceId || user.refranceId;
      const res = await axiosApi.get(`UserList/GetAdminRec?refranceId2=${encodeURIComponent(refId)}`);
      const responseData = res.data;
      const list = Array.isArray(responseData)
        ? responseData
        : responseData?.result || responseData?.data || responseData?.users || [];
      setAdminRecUsers(list);
    } catch (error) {
      toast.error(error?.message || "Failed to fetch admin records");
    } finally {
      setAdminRecLoading(false);
    }
  };

  const rawUsers = userData?.data?.result || userData?.result || userData;
  const users = Array.isArray(rawUsers) ? rawUsers : [];
  const filtersOn = !!(searchQuery || roleFilter || statusFilter);
  const canReset = filtersOn || currentPage > 1;

  const pageActive = users.filter((u) => u.isLoggedIn).length;
  const totalUsers = counts?.total ?? users.length;
  const activeUsers = counts?.active ?? pageActive;
  const inactiveUsers = counts?.inactive ?? users.length - pageActive;

  const matching = counts
    ? statusFilter === "true"
      ? counts.active
      : statusFilter === "false"
        ? counts.inactive
        : counts.total
    : undefined;
  const apiPages = fromApi("totalPages", "pageCount");
  const totalPages = Math.max(1, matching !== undefined ? Math.ceil(matching / PAGE_SIZE) : apiPages ?? 1);

  const tiles = [
    { label: counts ? "Total users" : "Users on this page", value: totalUsers, icon: FiUsers, tone: "from-[#1047D5] to-[#3969FE]", soft: "bg-blue-50 text-blue-600" },
    { label: "Active", value: activeUsers, icon: FiCheckCircle, tone: "from-emerald-500 to-teal-500", soft: "bg-emerald-50 text-emerald-600" },
    { label: "Inactive", value: inactiveUsers, icon: FiMinusCircle, tone: "from-slate-400 to-slate-500", soft: "bg-slate-100 text-slate-500" },
  ];

  const Actions = ({ user }) => (
    <div className="flex items-center justify-end gap-1.5 xl:justify-center">
      {isSuperAdmin && (
        <button
          type="button"
          aria-label={`View records for ${user.empName || "user"}`}
          title="View Admin Records"
          onClick={() => handleViewAdminRec(user)}
          className={`grid size-9 place-items-center rounded-lg bg-emerald-50 text-emerald-600 transition hover:bg-emerald-100 cursor-pointer ${focusRing}`}
        >
          <FiEye size={16} />
        </button>
      )}
      <button
        type="button"
        aria-label={`Edit ${user.empName || "user"}`}
        title="Edit"
        onClick={() => handleEdit(user.empId)}
        className={`grid size-9 place-items-center rounded-lg bg-blue-50 text-blue-600 transition hover:bg-blue-100 cursor-pointer ${focusRing}`}
      >
        <FiEdit2 size={16} />
      </button>
      <button
        type="button"
        aria-label={`Delete ${user.empName || "user"}`}
        title="Delete"
        onClick={() => handleDeleteClick(user)}
        className={`grid size-9 place-items-center rounded-lg bg-rose-50 text-rose-500 transition hover:bg-rose-100 hover:text-rose-600 cursor-pointer ${focusRing}`}
      >
        <FiTrash2 size={16} />
      </button>
    </div>
  );

  return (
    <>
      <style>
        {`
          @keyframes userIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
          .user-in { animation: userIn 0.45s cubic-bezier(0.16, 1, 0.3, 1) both; }
          @media (prefers-reduced-motion: reduce) { .user-in { animation: none; } }
        `}
      </style>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 font-['outfit'] shadow-[0_8px_30px_-12px_rgba(16,71,213,0.15)] sm:p-6">
        {/* Header band */}
        <div className="relative mb-6 overflow-hidden rounded-2xl bg-linear-to-r from-[#EEF3FF] via-white to-[#E6EEFF] p-4 ring-1 ring-inset ring-blue-100 sm:p-5">
          <span aria-hidden className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-blue-400/15 blur-2xl" />
          <span aria-hidden className="pointer-events-none absolute -bottom-20 left-1/3 h-40 w-40 rounded-full bg-indigo-400/10 blur-2xl" />

          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="m-0 text-xl font-semibold tracking-wide text-slate-900 sm:text-2xl">User List</h2>
              <p className="m-0 mt-1 text-sm text-slate-500">Add people, set their role and manage who can sign in.</p>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleReset}
                disabled={!canReset}
                title={canReset ? "Clear search and filters" : "Nothing to reset"}
                className={`inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-slate-700 shadow-sm ring-1 ring-slate-200 transition hover:bg-slate-50 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-white sm:flex-none ${focusRing}`}
              >
                <FiRefreshCw size={15} className={canReset ? "" : "opacity-60"} /> Reset
              </button>
              <button
                type="button"
                onClick={() => {
                  setUserId(null);
                  setCreateModal(true);
                }}
                className={`inline-flex h-11 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-linear-to-r from-[#1047D5] to-[#3969FE] px-5 text-sm font-semibold tracking-wide text-white shadow-lg shadow-blue-600/30 transition hover:-translate-y-0.5 hover:brightness-110 cursor-pointer sm:flex-none ${focusRing}`}
              >
                Create user
              </button>
            </div>
          </div>

          {/* Search + filters */}
          <div className="relative mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
            <div className="relative sm:col-span-2 lg:col-span-8">
              <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input
                type="text"
                aria-label="Search users"
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                placeholder="Search by name, email or contact"
                className="h-11 w-full rounded-xl border border-white bg-white/90 pl-10 pr-10 text-sm text-slate-700 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
                >
                  <FiX size={15} />
                </button>
              )}
            </div>

            <div className="relative lg:col-span-2">
              <select
                aria-label="Filter by role"
                value={roleFilter}
                onChange={(e) => {
                  setRoleFilter(e.target.value);
                  setCurrentPage(1);
                  setActiveDropdown(null);
                  e.target.blur();
                }}
                onFocus={() => setActiveDropdown("role")}
                onBlur={() => setActiveDropdown(null)}
                className={selectClass}
              >
                <option value="">All roles</option>
                <option value="moderator">Moderator</option>
                <option value="operator">Operator</option>
              </select>
              <FiChevronDown
                size={17}
                className={`pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 transition-transform duration-300 ${activeDropdown === "role" ? "rotate-180" : ""}`}
              />
            </div>

            <div className="relative lg:col-span-2">
              <select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                  setActiveDropdown(null);
                  e.target.blur();
                }}
                onFocus={() => setActiveDropdown("status")}
                onBlur={() => setActiveDropdown(null)}
                className={selectClass}
              >
                <option value="">All status</option>
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
              <FiChevronDown
                size={17}
                className={`pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 transition-transform duration-300 ${activeDropdown === "status" ? "rotate-180" : ""}`}
              />
            </div>
          </div>

          <div className="relative mt-4 grid grid-cols-3 gap-2 sm:gap-3">
            {tiles.map(({ label, value, icon: Icon, tone, soft }) => (
              <div key={label} className="relative overflow-hidden rounded-xl bg-white p-3 shadow-sm ring-1 ring-slate-100 transition hover:-translate-y-0.5 hover:shadow-md sm:p-4">
                <span aria-hidden className={`absolute inset-x-0 top-0 h-1 bg-linear-to-r ${tone}`} />
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="m-0 text-xl font-semibold leading-none text-slate-900 tabular-nums sm:text-2xl">{value}</p>
                    <p className="m-0 mt-2 text-xs font-medium text-slate-500">{label}</p>
                  </div>
                  <span className={`hidden size-10 shrink-0 place-items-center rounded-xl sm:grid ${soft}`}>
                    <Icon size={18} />
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Column labels (xl+) */}
        {users.length > 0 && (
          <div className={`hidden xl:grid ${GRID} gap-4 rounded-xl bg-[#F1F4FC] py-3 pl-6 pr-4 text-[13px] font-semibold tracking-wide text-slate-600`}>
            <span>Sr</span>
            <span>User</span>
            <span>Role</span>
            <span>Created on</span>
            <span>Status</span>
            <span className="text-center">Action</span>
          </div>
        )}

        {/* Rows / cards */}
        <div className="mt-3 space-y-2.5">
          {users.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-slate-200 px-4 py-14 text-center">
              <span className="grid h-12 w-12 place-items-center rounded-full bg-slate-100 text-slate-400">
                <FiInbox size={22} />
              </span>
              <div>
                <p className="m-0 text-sm font-semibold text-slate-700">No users found</p>
                <p className="m-0 mt-1 text-sm text-slate-400">
                  {filtersOn ? "Try a different search or filter." : "Create your first user to get started."}
                </p>
              </div>
              {filtersOn && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="rounded-lg border border-blue-600 px-4 py-2 text-xs font-semibold text-blue-600 transition hover:bg-blue-50 cursor-pointer"
                >
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            users.map((user, index) => (
              <div
                key={user.id || user.empId}
                style={{ animationDelay: `${Math.min(index, 10) * 45}ms` }}
                className={`user-in relative grid grid-cols-1 items-center gap-3 overflow-hidden rounded-xl border border-slate-200 bg-white py-4 pl-6 pr-4 transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-[0_10px_24px_-10px_rgba(16,71,213,0.28)] xl:gap-4 ${GRID}`}
              >
                <span aria-hidden className={`absolute inset-y-0 left-0 w-1.5 ${user.isLoggedIn ? "bg-emerald-500" : "bg-slate-300"}`} />

                <span className="hidden text-sm font-medium text-slate-400 xl:block">{index + 1}</span>

                {/* User */}
                <div className="flex min-w-0 items-center gap-3">
                  <span className={`grid size-11 shrink-0 place-items-center rounded-full bg-linear-to-br text-sm font-semibold text-white shadow-sm ${tileFor(user.empName)}`}>
                    {initials(user.empName)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="m-0 truncate text-[15px] font-semibold text-slate-900" title={user.empName}>
                        <span className="mr-2 text-xs font-medium text-slate-400 xl:hidden">{index + 1}</span>
                        {user.empName || "User"}
                      </p>
                      <span className={`shrink-0 xl:hidden ${roleClass(user.role)}`}>{user.role}</span>
                    </div>
                    <p className="m-0 mt-0.5 truncate text-xs text-slate-500" title={user.empEmail}>{user.empEmail}</p>
                    <p className="m-0 mt-0.5 flex items-center gap-1 text-xs text-slate-400">
                      <FiPhone size={11} /> {user.contact || user.cont || "NA"}
                    </p>
                  </div>
                </div>

                {/* Role (xl) */}
                <div className="hidden xl:block"><span className={roleClass(user.role)}>{user.role}</span></div>

                {/* Created on */}
                <div className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600 xl:bg-transparent xl:p-0">
                  <FiCalendar size={14} className="shrink-0 text-blue-500" />
                  <span className="min-w-0">
                    <span className="text-xs text-slate-400 xl:hidden">Created: </span>
                    {user.dateTime?.split(" ")[0]}
                    {user.refranceId && (
                      <span className="ml-3 text-xs text-slate-400 xl:hidden">Ref: <b className="font-semibold text-slate-600">{user.refranceId}</b></span>
                    )}
                  </span>
                </div>

                {/* Status */}
                <div className="flex items-center justify-between xl:block">
                  <span className="text-xs text-slate-400 xl:hidden">Status</span>
                  <StatusPill on={!!user.isLoggedIn} />
                </div>

                {/* Actions */}
                <div className="border-t border-slate-100 pt-3 xl:border-0 xl:pt-0">
                  <Actions user={user} />
                </div>
              </div>
            ))
          )}
        </div>

        {/* Pagination */}
        <div className="mt-6">
          <Pagination
            totalPages={totalPages}
            currentPage={currentPage}
            onPageChange={(page) => setCurrentPage(page)}
          />
        </div>
      </section>

      {/* Admin Records Modal */}
      {adminRecModal &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 sm:p-6 font-['outfit']"
            onClick={() => setAdminRecModal(false)}
          >
            <div
              className="relative w-full max-w-4xl max-h-[85vh] overflow-hidden rounded-2xl bg-white shadow-2xl border border-slate-200 flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 bg-linear-to-r from-[#EEF3FF] via-white to-[#E6EEFF] shrink-0">
                <div>
                  <h3 className="text-lg font-semibold text-slate-900 m-0">
                    Admin Records: {selectedAdminRow?.empName}
                  </h3>
                  <p className="text-xs text-slate-500 m-0 mt-0.5">
                    Users belonging to reference ID: {selectedAdminRow?.referenceId || selectedAdminRow?.refranceId || "N/A"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAdminRecModal(false)}
                  className="grid h-8 w-8 place-items-center rounded-lg hover:bg-red-500 duration-300 ease-in hover:text-white bg-white text-slate-400 shadow-sm ring-1 ring-slate-200 transition cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div className="p-6 overflow-y-auto flex-1 bg-slate-50/50">
                {adminRecLoading ? (
                  <div className="flex flex-col items-center justify-center py-16 gap-3">
                    <div className="h-8 w-8 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
                    <p className="text-sm font-medium text-slate-500">Loading admin records...</p>
                  </div>
                ) : adminRecUsers && adminRecUsers.length > 0 ? (
                  <div className="space-y-3">
                    {adminRecUsers.map((u, idx) => (
                      <div
                        key={u.id || u.empId || idx}
                        className="grid grid-cols-1 sm:grid-cols-[1.5fr_1fr_auto] items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                      >
                        {/* Left: Avatar + Name & Email */}
                        <div className="flex items-center gap-3 min-w-0">
                          <span className={`grid size-10 shrink-0 place-items-center rounded-full bg-linear-to-br text-xs font-semibold text-white shadow-sm ${tileFor(u.empName)}`}>
                            {initials(u.empName)}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="m-0 truncate text-sm font-semibold text-slate-900">{u.empName || "User"}</p>
                            <p className="m-0 truncate text-xs text-slate-500">{u.empEmail || "No email"}</p>
                            <p className="m-0 mt-0.5 flex items-center gap-1 text-xs text-slate-400 lg:hidden">
                              <FiPhone size={11} /> {u.contact || u.cont || "NA"}
                            </p>
                          </div>
                        </div>

                        {/* Center: Contact Number (lg+) */}
                        <div className="hidden lg:flex items-center gap-1.5 text-xs text-slate-600 min-w-0">
                          <FiPhone size={12} className="text-blue-500 shrink-0" />
                          <span className="truncate font-medium">{u.contact || u.cont || "NA"}</span>
                        </div>

                        {/* Right: Role & Status */}
                        <div className="flex items-center justify-between sm:justify-end gap-3 text-xs text-slate-600">
                          <span className={roleClass(u.role)}>{u.role || "N/A"}</span>
                          <StatusPill on={!!u.isLoggedIn} />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-16 text-center">
                    <span className="grid h-12 w-12 place-items-center rounded-full bg-slate-100 text-slate-400 mb-2">
                      <FiInbox size={24} />
                    </span>
                    <p className="text-sm font-semibold text-slate-700">No records found</p>
                    <p className="text-xs text-slate-400 mt-1">No associated users were returned for this reference ID.</p>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end border-t border-slate-100 px-6 py-3 bg-slate-50 shrink-0">
                <button
                  type="button"
                  onClick={() => setAdminRecModal(false)}
                  className="bg-slate-200 px-5 py-2 text-xs rounded-lg hover:bg-red-500 duration-300 ease-in hover:text-white font-semibold text-slate-700 transition cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}

      {/* Create form modal */}
      {createModal && (
        <CreateUserForm
          setCreateModal={setCreateModal}
          createModal={createModal}
          userId={userId}
        />
      )}

      {/* Reusable Delete Modal */}
      <DeleteModal
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleConfirmDelete}
        title="Delete User?"
        description="Are you sure you want to delete"
        itemName={selectedUser?.empName || "User"}
        isLoading={isDeleting}
      />
    </>
  );
}