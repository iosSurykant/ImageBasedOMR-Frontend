import { useEffect, useState, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import CreateTestModal from "./CreateTestModal";
import UploadFileModal from "./UploadFileModal";
import Pagination from "../../components/common/Pagination";
import { useDispatch, useSelector } from "react-redux";
import { fetchTemplates } from "../../redux/reducers/templateSlice";
import { fetchTestList } from "../../redux/reducers/testSlice";
import { deleteTest } from "../../services/api/testService";
import { HiOutlineDotsVertical } from "react-icons/hi";
import {
  FiEdit2,
  FiSearch,
  FiPlus,
  FiUploadCloud,
  FiCheckCircle,
  FiImage,
  FiInbox,
  FiLayers,
  FiZap,
  FiClock,
  FiFileText,
  FiExternalLink,
} from "react-icons/fi";
import { RiDeleteBin6Line } from "react-icons/ri";
import { MdOutlineDocumentScanner, MdOutlineFactCheck } from "react-icons/md";
import { toast } from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import { DeleteModal } from "../../components/common/Delete&Submit";
import axiosApi from "../../Interceptor/axios";

// One grid template shared by the header row and every test row (desktop)
const GRID =
  "lg:grid-cols-[3rem_minmax(0,2fr)_minmax(0,1.6fr)_minmax(0,1.4fr)_7.5rem_13rem]";

const ACTION_BTN =
  "inline-flex w-32 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold tracking-wide text-white shadow-sm transition focus-visible:outline-2 focus-visible:outline-offset-2 cursor-pointer";

// Status -> look. Rail = coloured edge on the row, so status is readable at a glance.
const STATUS_STYLES = {
  Active: {
    tile: "from-emerald-400 to-teal-600",
    rail: "bg-emerald-500",
    pill: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    dot: "bg-emerald-500",
  },
  Pending: {
    tile: "from-amber-300 to-orange-500",
    rail: "bg-amber-400",
    pill: "bg-amber-50 text-amber-700 ring-amber-200",
    dot: "bg-amber-400",
  },
  Complete: {
    tile: "from-indigo-400 to-blue-600",
    rail: "bg-indigo-300",
    pill: "bg-indigo-50 text-indigo-700 ring-indigo-200",
    dot: "bg-indigo-400",
  },
};

const getStatusText = (status) => {
  if (status === "C") return "Complete";
  if (status === "Y") return "Active";
  if (status === "N") return "Pending";
  return status;
};

const TestManagementList = () => {
  const [formData, setFormData] = useState({
    template: "",
    testName: "",
    notes: "",
    testId: "",
  });

  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { list: templatesRaw } = useSelector((state) => state.templates);
  // The API can return { body: [...], count } or a plain array - always work with an array
  const templates = Array.isArray(templatesRaw?.body)
    ? templatesRaw.body
    : Array.isArray(templatesRaw)
      ? templatesRaw
      : [];
  const { list: testList, loading } = useSelector((state) => state.tests);

  const [createModal, setCreateModal] = useState(false);
  const [uploadModal, setUploadModal] = useState(false);
  const [uploadRowData, setUploadRowData] = useState(null);
  const [threeDotModal, setThreeDotModal] = useState(null);
  const [menuCoords, setMenuCoords] = useState(null);

  // States for Test Images Modal
  const [imagesModal, setImagesModal] = useState(false);
  const [imagesLoading, setImagesLoading] = useState(false);
  const [testImages, setTestImages] = useState([]);
  const [selectedTestForImages, setSelectedTestForImages] = useState(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const [edit, setEdit] = useState(false);
  const [page, setPage] = useState(1);

  const [deleteTarget, setDeleteTarget] = useState(null); // { testId, testName }
  const [deleting, setDeleting] = useState(false);

  const ignorePageChangeRef = useRef(false);
  const setIgnorePageChange = useCallback(() => {
    ignorePageChangeRef.current = true;
    setTimeout(() => {
      ignorePageChangeRef.current = false;
    }, 100);
  }, []);

  const range = 6;
  const totalCount = testList?.count || 0;
  const totalPages = Math.ceil(totalCount / range) || 1;
  const records = Array.isArray(testList?.record) ? testList.record : [];
  const activeDataPage = testList?.page ?? page;

  const countBy = (label) =>
    records.filter((r) => getStatusText(r.status) === label).length;
  const stats = [
    {
      label: "Total tests",
      value: totalCount,
      icon: FiLayers,
      tone: "from-[#1047D5] to-[#3969FE]",
      soft: "bg-blue-50 text-blue-600",
    },
    {
      label: "Ready to scan",
      value: countBy("Active"),
      icon: FiZap,
      tone: "from-emerald-500 to-teal-500",
      soft: "bg-emerald-50 text-emerald-600",
      hint: "this page",
    },
    {
      label: "Awaiting upload",
      value: countBy("Pending"),
      icon: FiClock,
      tone: "from-amber-400 to-orange-500",
      soft: "bg-amber-50 text-amber-600",
      hint: "this page",
    },
    {
      label: "Completed",
      value: countBy("Complete"),
      icon: FiCheckCircle,
      tone: "from-indigo-500 to-blue-500",
      soft: "bg-indigo-50 text-indigo-600",
      hint: "this page",
    },
  ];

  const getMatchingTemplate = (row) => {
    const targetId = row?.templateId || row?.TemplateId;
    if (!targetId) return null;
    return templates?.find(
      (template) => Number(template.id) === Number(targetId),
    );
  };

  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
    setPage(1);
  };

  const closeMenu = () => {
    setThreeDotModal(null);
    setMenuCoords(null);
  };

  // Smart auto-flip positioning for the row menu
  const handleDotClick = (e, rowData) => {
    e.stopPropagation();

    const testId = rowData.testId || rowData.TestId || "";

    if (threeDotModal?.testId === testId) {
      closeMenu();
    } else {
      const rect = e.currentTarget.getBoundingClientRect();
      const menuWidth = 170;
      const menuHeight = 100;
      const spaceBelow = window.innerHeight - rect.bottom;
      const opensAbove = spaceBelow < menuHeight;

      setMenuCoords({
        top: opensAbove
          ? rect.top + window.scrollY - menuHeight - 4
          : rect.bottom + window.scrollY + 4,
        left: rect.right + window.scrollX - menuWidth,
      });
      setThreeDotModal({ ...rowData, testId });
    }
  };

  const handleOpenImagesModal = async (row) => {
    setSelectedTestForImages(row);
    setImagesModal(true);
    setImagesLoading(true);
    setTestImages([]);
    try {
      const baseUrl = import.meta.env.VITE_BACKEND_URL;
      const testName = row.testName || "";
      const res = await axiosApi.get(
        `${baseUrl}api/Template/TestIamges?TestName=${encodeURIComponent(testName)}`
      );
      const responseData = res.data;
      setTestImages(
        Array.isArray(responseData)
          ? responseData
          : responseData?.images || responseData?.data || responseData?.record || []
      );
    } catch (error) {
      toast.error(error?.message || "Failed to fetch test images");
    } finally {
      setImagesLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchTerm), 400);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  useEffect(() => {
    if (ignorePageChangeRef.current) {
      ignorePageChangeRef.current = false;
      return;
    }
    dispatch(
      fetchTestList({ search: debouncedSearch, page: page, range: range }),
    );
  }, [debouncedSearch, page, dispatch]);

  useEffect(() => {
    dispatch(fetchTemplates());
  }, [dispatch]);

  useEffect(() => {
    const handleCloseMenu = () => {
      setThreeDotModal(null);
      setMenuCoords(null);
    };
    window.addEventListener("click", handleCloseMenu);
    window.addEventListener("scroll", handleCloseMenu, true);
    return () => {
      window.removeEventListener("click", handleCloseMenu);
      window.removeEventListener("scroll", handleCloseMenu, true);
    };
  }, []);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await deleteTest(deleteTarget.testId);

      if (res.status === 200) {
        toast.success(res.message);

        if (page === 1) {
          dispatch(fetchTestList({ search: debouncedSearch, page: 1, range }));
        } else {
          setPage(1);
        }
      }
    } catch (error) {
      toast.error(error?.message || String(error));
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
  };

  const editTestHandler = (rowData) => {
    setFormData({
      template:
        rowData.templateId || rowData.TemplateId || rowData.template || "",
      testName: rowData.testName || "",
      notes: rowData.notes || "",
      testId: rowData.testId || rowData.TestId || "",
    });

    setEdit(true);
    setCreateModal(true);
    closeMenu();
  };

  const handleNavigate = (rowData) => {
    navigate(
      `/app/omr-dashboard?tstId=${rowData?.testId}&tstName=${encodeURIComponent(rowData?.testName)}&tId=${rowData?.templateId}&timgs=${rowData.totalImages}&Sr=${rowData.sr}`,
    );
  };

  const openUpload = (row) => {
    setFormData((prev) => ({
      ...prev,
      testName: row.testName,
      testId: row.testId || row.TestId || "",
    }));
    setUploadRowData(row);
    setUploadModal(true);
  };

  const openCreate = () => {
    setEdit(false);
    setFormData({ template: "", testName: "", notes: "", testId: "" });
    setCreateModal(true);
  };

  // ---------- Action cell (Scan / Upload / Finished + menu) ----------
  const renderActions = (row, statusText) => {
    const isComplete = statusText === "Complete";
    const imageCount = Number(row.totalImages) || 0;

    return (
      <div className="flex items-center justify-center gap-2">
        {/* Complete -> Data Review (green) */}
        {isComplete && (
          <button
            type="button"
            onClick={() => navigate("/app/data-finalization")}
            className={`${ACTION_BTN} bg-emerald-600 shadow-emerald-600/20 hover:bg-emerald-700 focus-visible:outline-emerald-600`}
          >
            <MdOutlineFactCheck size={15} /> Data Review
          </button>
        )}

        {statusText === "Active" && (
          <>
            {imageCount > 0 && (
              <button
                type="button"
                onClick={() => handleOpenImagesModal(row)}
                className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-200 cursor-pointer"
                title={`${imageCount} images uploaded (Click to view)`}
              >
                <FiImage size={12} /> {imageCount}
              </button>
            )}
            {/* Active -> Start Scan (blue) */}
            <button
              type="button"
              onClick={() => handleNavigate(row)}
              className={`${ACTION_BTN} bg-blue-600 shadow-blue-600/20 hover:bg-blue-700 focus-visible:outline-blue-600`}
            >
              <MdOutlineDocumentScanner size={15} /> Start Scan
            </button>
          </>
        )}

        {/* Pending -> Upload (red) */}
        {statusText === "Pending" && (
          <button
            type="button"
            onClick={() => openUpload(row)}
            className={`${ACTION_BTN} bg-red-600 shadow-red-600/20 hover:bg-red-700 focus-visible:outline-red-600`}
          >
            <FiUploadCloud size={15} /> Upload
          </button>
        )}

        <button
          type="button"
          aria-label="More options"
          disabled={isComplete}
          onClick={(e) => handleDotClick(e, row)}
          className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer"
        >
          <HiOutlineDotsVertical size={18} />
        </button>
      </div>
    );
  };

  return (
    <>
      <style>
        {`
                    @keyframes rowIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
                    .row-in { animation: rowIn 0.45s cubic-bezier(0.16, 1, 0.3, 1) both; }
                    @media (prefers-reduced-motion: reduce) { .row-in { animation: none; } }
                `}
      </style>
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 font-['outfit'] shadow-[0_8px_30px_-12px_rgba(16,71,213,0.15)]">
        {/* Header band */}
        <div className="relative mb-5 overflow-hidden rounded-2xl bg-linear-to-r from-[#EEF3FF] via-white to-[#E6EEFF] p-5 ring-1 ring-inset ring-blue-100">
          <span
            aria-hidden
            className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-blue-400/15 blur-2xl"
          />
          <span
            aria-hidden
            className="pointer-events-none absolute -bottom-20 left-1/3 h-40 w-40 rounded-full bg-indigo-400/10 blur-2xl"
          />

          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="m-0 text-2xl font-semibold tracking-wide text-slate-900">
                Tests List
              </h3>
              <p className="m-0 mt-1 text-sm text-slate-500">
                Create tests, upload sheets and start scanning.
              </p>
            </div>

            <div className="flex w-full items-center gap-3 sm:w-auto">
              <div className="relative w-full sm:w-72">
                <FiSearch
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  size={16}
                />
                <input
                  type="text"
                  aria-label="Search tests by name"
                  className="h-11 w-full rounded-xl border border-white bg-white/90 pl-10 pr-4 text-sm text-slate-700 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  placeholder="Search test name"
                  value={searchTerm}
                  onChange={handleSearchChange}
                />
              </div>
              <button
                type="button"
                onClick={openCreate}
                className="inline-flex h-11 items-center gap-2 whitespace-nowrap rounded-xl bg-linear-to-r from-[#1047D5] to-[#3969FE] px-5 text-sm font-semibold tracking-wide text-white shadow-lg shadow-blue-600/30 transition hover:-translate-y-0.5 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 cursor-pointer"
              >
                <FiPlus size={18} /> Create test
              </button>
            </div>
          </div>

          {/* Stat tiles */}
          <div className="relative mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {stats.map(({ label, value, icon: Icon, soft, tone, hint }) => (
              <div
                key={label}
                className="group/stat relative overflow-hidden rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-100 transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <span
                  aria-hidden
                  className={`absolute inset-x-0 top-0 h-1 bg-linear-to-r ${tone}`}
                />
                <div className="flex items-center justify-between">
                  <div>
                    <p className="m-0 text-2xl font-semibold leading-none text-slate-900">
                      {loading ? "-" : value}
                    </p>
                    <p className="m-0 mt-2 text-xs font-medium text-slate-500">
                      {label}
                      {hint && (
                        <span className="text-slate-400"> ({hint})</span>
                      )}
                    </p>
                  </div>
                  <span
                    className={`grid h-10 w-10 place-items-center rounded-xl ${soft}`}
                  >
                    <Icon size={18} />
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Column labels (desktop only) */}
        <div
          className={`hidden lg:grid ${GRID} gap-4 rounded-xl bg-[#F1F4FC] py-3 pl-6 pr-4 text-[13px] font-semibold tracking-wide text-slate-600`}
        >
          <span className="text-center">Sr.</span>
          <span className="text-center">Test name</span>
          <span className="text-center">Template</span>
          <span className="text-center">Note</span>
          <span className="text-center">Status</span>
          <span className="text-center">Action</span>
        </div>

        {/* Rows */}
        <div className="mt-3 space-y-2.5">
          {loading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-[76px] animate-pulse rounded-xl border border-slate-100 bg-slate-50"
              />
            ))
          ) : records.length > 0 ? (
            records.map((row, index) => {
              const rowKey = row.testId || index;
              const matchingTemplate = getMatchingTemplate(row);
              const statusText = getStatusText(row.status);
              const style = STATUS_STYLES[statusText] || STATUS_STYLES.Pending;
              const srNumber = (activeDataPage - 1) * range + index + 1;
              const isComplete = statusText === "Complete";

              return (
                <div
                  key={rowKey}
                  style={{ animationDelay: `${index * 55}ms` }}
                  className={`row-in group relative grid grid-cols-1 items-center gap-3 overflow-hidden rounded-xl border border-slate-200 bg-white py-4 pl-6 pr-4 transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-[0_10px_24px_-10px_rgba(16,71,213,0.28)] lg:gap-4 ${GRID} ${isComplete ? "bg-slate-50/50" : ""}`}
                >
                  {/* Status rail */}
                  <span
                    aria-hidden
                    className={`absolute inset-y-0 left-0 w-1.5 ${style.rail}`}
                  />

                  {/* Sr */}
                  <span className="hidden text-center text-sm font-medium text-slate-400 lg:block">
                    {srNumber}
                  </span>

                  {/* Test name */}
                  <div className="flex min-w-0 items-center gap-3 lg:justify-center">
                    <span
                      className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-linear-to-br text-sm font-semibold text-white shadow-sm ${style.tile}`}
                    >
                      {(row.testName || "?").trim().slice(0, 2).toUpperCase()}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <p
                          className="m-0 truncate text-[15px] font-semibold text-slate-900"
                          title={row.testName}
                        >
                          <span className="mr-2 text-xs font-medium text-slate-400 lg:hidden">
                            #{srNumber}
                          </span>
                          {row.testName}
                        </p>
                        <span
                          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset lg:hidden ${style.pill}`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${style.dot}`}
                          />
                          {statusText}
                        </span>
                      </div>
                      <p className="m-0 mt-0.5 text-xs text-slate-400">
                        Test ID: {row.testId || row.TestId || "-"}
                      </p>
                    </div>
                  </div>

                  {/* Template */}
                  <div className="flex min-w-0 items-center gap-2.5 rounded-lg bg-slate-50 px-3 py-2 lg:justify-center lg:bg-transparent lg:p-0">
                    <span className="hidden h-8 w-8 shrink-0 place-items-center rounded-lg bg-blue-50 text-blue-600 sm:grid">
                      <FiFileText size={15} />
                    </span>
                    <div className="min-w-0">
                      <p className="m-0 text-[11px] font-medium text-slate-400 lg:hidden">
                        Template
                      </p>
                      <p
                        className="m-0 truncate text-sm font-medium text-slate-700"
                        title={matchingTemplate?.fileName}
                      >
                        {matchingTemplate?.fileName || "NA"}
                      </p>
                      <p className="m-0 mt-0.5 text-xs text-slate-400">
                        Code: {matchingTemplate?.id || "NA"}
                      </p>
                    </div>
                  </div>

                  {/* Note */}
                  <div className="min-w-0 lg:text-center">
                    <p className="m-0 text-[11px] font-medium text-slate-400 lg:hidden">
                      Note
                    </p>
                    <p
                      className="m-0 truncate text-sm text-slate-600"
                      title={row.notes}
                    >
                      {row.notes || "-"}
                    </p>
                  </div>

                  {/* Status (desktop) */}
                  <div className="hidden text-center lg:block">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${style.pill}`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${style.dot}`}
                      />
                      {statusText}
                    </span>
                  </div>

                  {/* Actions */}
                  <div className="border-t border-slate-100 pt-3 lg:border-0 lg:pt-0">
                    {renderActions(row, statusText)}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-slate-200 py-14 text-center">
              <span className="grid h-12 w-12 place-items-center rounded-full bg-slate-100 text-slate-400">
                <FiInbox size={22} />
              </span>
              <div>
                <p className="m-0 text-sm font-semibold text-slate-700">
                  No tests found
                </p>
                <p className="m-0 mt-1 text-sm text-slate-400">
                  {debouncedSearch
                    ? "Try a different name, or create a new test."
                    : "Create your first test to start scanning."}
                </p>
              </div>
              <button
                type="button"
                onClick={openCreate}
                className="rounded-lg border border-blue-600 px-4 py-2 text-xs font-semibold text-blue-600 transition hover:bg-blue-50 cursor-pointer"
              >
                Create test
              </button>
            </div>
          )}
        </div>

        {/* Pagination */}
        <div className="mt-6">
          <Pagination
            totalPages={totalPages}
            totalItems={range}
            currentPage={page}
            onPageChange={(p) => setPage(p)}
          />
        </div>
      </div>

      {/* Test Images Modal */}
      {imagesModal &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/50 backdrop-blur-xs font-['outfit']"
            onClick={() => setImagesModal(false)}
          >
            <div
              className="relative w-full max-w-4xl h-[90vh] max-h-[90vh] overflow-hidden rounded-2xl bg-white shadow-2xl border border-slate-200 flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 bg-linear-to-r from-[#EEF3FF] via-white to-[#E6EEFF] shrink-0">
                <div>
                  <h3 className="text-lg font-semibold text-slate-900 m-0">
                    Test Images: {selectedTestForImages?.testName}
                  </h3>
                  <p className="text-xs text-slate-500 m-0 mt-0.5">
                    Images fetched for test name: {selectedTestForImages?.testName}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setImagesModal(false)}
                  className="grid h-8 w-8 place-items-center rounded-lg bg-white text-red-500 shadow-sm ring-1 ring-slate-200 hover:text-white font-semibold hover:bg-red-500 duration-300 transition ease-in cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div className="p-6 overflow-y-auto flex-1 bg-slate-50/50 flex flex-col gap-6">
                {imagesLoading ? (
                  <div className="flex flex-col items-center justify-center py-16 gap-3">
                    <div className="h-8 w-8 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
                    <p className="text-sm font-medium text-slate-500">
                      Loading test images...
                    </p>
                  </div>
                ) : testImages && testImages.length > 0 ? (
                  testImages.map((img, idx) => {
                    const imgUrl = typeof img === "string" ? img : img.url || img.imageUrl || img.path || "";
                    const normalizedPath = imgUrl.replace(/\\/g, "/").replace(/^\/+/, "");
                    const cleanBaseUrl = (import.meta.env.VITE_BACKEND_URL || "").replace(/\/+$/, "");
                    const fullImgUrl = imgUrl.startsWith("http") ? imgUrl : `${cleanBaseUrl}/${normalizedPath}`;

                    return (
                      <div
                        key={idx}
                        className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-900/10 shadow-md flex items-center justify-center group h-full min-h-[600px]"
                      >
                        <img
                          src={fullImgUrl}
                          alt={`Test Image ${idx + 1}`}
                          className="w-full h-full object-contain"
                          onError={(e) => {
                            e.target.onerror = null;
                            e.target.src = "https://placehold.co/800x600?text=Image+Not+Found";
                          }}
                        />
                        <a
                          href={fullImgUrl}
                          target="_blank"
                          rel="noreferrer"
                          title="Open Full Size"
                          className="absolute top-4 right-4 grid h-10 w-10 place-items-center rounded-xl bg-slate-900/80 backdrop-blur-md text-white shadow-lg transition hover:bg-blue-600 cursor-pointer"
                        >
                          <FiExternalLink size={18} />
                        </a>
                      </div>
                    );
                  })
                ) : (
                  <div className="flex flex-col items-center justify-center py-16 text-center">
                    <span className="grid h-12 w-12 place-items-center rounded-full bg-slate-100 text-slate-400 mb-2">
                      <FiImage size={24} />
                    </span>
                    <p className="text-sm font-semibold text-slate-700">
                      No images found
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      No images were returned for this test.
                    </p>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end border-t border-slate-100 px-6 py-3 bg-slate-50 shrink-0">
                <button
                  type="button"
                  onClick={() => setImagesModal(false)}
                  className="rounded-lg bg-slate-200 px-5 py-2 text-xs font-semibold text-slate-700 transition ease-in hover:text-white duration-300 hover:bg-red-500 cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}

      {/* Create test modal */}
      {createModal && (
        <CreateTestModal
          setCreateModal={setCreateModal}
          setUploadModal={setUploadModal}
          formData={formData}
          setFormData={setFormData}
          templates={templates}
          edit={edit}
          setEdit={setEdit}
          searchTerm={debouncedSearch}
          range={range}
          setPage={setPage}
          setIgnorePageChange={setIgnorePageChange}
        />
      )}

      {/* Upload file modal */}
      {uploadModal && (
        <UploadFileModal
          setUploadModal={setUploadModal}
          rowData={uploadRowData}
          testName={formData.testName}
          testId={formData.testId}
        />
      )}

      {/* Row menu (portal) */}
      {threeDotModal &&
        menuCoords &&
        createPortal(
          <div
            className="absolute z-[9999] w-[170px] overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-xl shadow-slate-900/10"
            style={{ top: `${menuCoords.top}px`, left: `${menuCoords.left}px` }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="flex w-full items-center gap-3 border-none bg-transparent px-4 py-2.5 text-left text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 cursor-pointer"
              onClick={() => editTestHandler(threeDotModal)}
            >
              <FiEdit2 size={16} />
              <span>Edit</span>
            </button>
            <div className="mx-3 border-t border-slate-100" />
            <button
              type="button"
              className="flex w-full items-center gap-3 border-none bg-transparent px-4 py-2.5 text-left text-sm font-medium text-rose-600 transition-colors hover:bg-rose-50 cursor-pointer"
              onClick={() => {
                setDeleteTarget({
                  testId: threeDotModal.testId,
                  testName: threeDotModal.testName,
                });
                closeMenu();
              }}
            >
              <RiDeleteBin6Line size={16} />
              <span>Delete</span>
            </button>
          </div>,
          document.body,
        )}
      {/* Delete confirmation modal */}
      <DeleteModal
        isOpen={!!deleteTarget}
        title="Delete test?"
        description={`Are you sure you want to delete this test ${deleteTarget?.testName || ""}`}
        isLoading={deleting}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </>
  );
};

export default TestManagementList;