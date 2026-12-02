/* eslint-disable react-hooks/set-state-in-effect */
import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { FiArrowLeft, FiEdit2, FiTrash2, FiAlertTriangle, FiRefreshCw, FiFile } from "react-icons/fi";
import { toast } from "react-hot-toast";
import { getTemplateLayout, deleteCustomDesign } from "../../services/api/CDService"
import BuilderCanvas from "./components/BuilderCanvas";
import { DownloadMenu } from "./components/BuilderToolbar";
import { downloadTemplateLayout } from "./downloadTemplate";
import { DeleteModal } from "../../components/common/Delete&Submit";

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";
const TemplateDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [layout, setLayout] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setLayout(await getTemplateLayout(id));
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Could not load the template.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  // downloads every page of the template at real paper size (300 DPI): png, jpeg or pdf
  const handleDownload = async (format = "png") => {
    if (!layout || downloading) return;
    setDownloading(true);
    try {
      await downloadTemplateLayout(layout, format);
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || "Could not create the file");
    } finally {
      setDownloading(false);
    }
  };

  const goBack = () => navigate("/app/custom-design");

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await deleteCustomDesign(id);
      toast.success("Template deleted successfully");
      setDeleteOpen(false);
      goBack();
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || "Failed to delete template");
      setDeleting(false);
    }
  };

  const renderBody = () => {
    if (loading) {
      return (
        <div role="status" aria-label="Loading template" className="space-y-4">
          <div className="h-[520px] animate-pulse rounded-2xl bg-slate-50" />
          <p className="m-0 flex items-center justify-center gap-2 text-sm text-slate-400">
            <span className="size-4 animate-spin rounded-full border-2 border-blue-200 border-t-blue-600 motion-reduce:animate-none" />
            Loading template...
          </p>
        </div>
      );
    }
    if (error) {
      return (
        <div role="alert" className="flex flex-col items-center gap-3 px-4 py-14 text-center">
          <span className="grid size-12 place-items-center rounded-full bg-rose-50 text-rose-500"><FiAlertTriangle size={22} /></span>
          <div>
            <p className="m-0 text-base font-semibold text-slate-800">Couldn't load the template</p>
            <p className="m-0 mt-1 text-sm text-slate-500">{error}</p>
          </div>
          <div className="mt-1 flex flex-wrap justify-center gap-2.5">
            <button type="button" onClick={load} className={`inline-flex items-center gap-2 rounded-xl bg-linear-to-r from-[#1047D5] to-[#3969FE] px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-600/25 transition hover:brightness-110 cursor-pointer ${focusRing}`}>
              <FiRefreshCw size={15} /> Try again
            </button>
            <button type="button" onClick={goBack} className={`inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-50 cursor-pointer ${focusRing}`}>
              <FiArrowLeft size={15} /> Back to Templates
            </button>
          </div>
        </div>
      );
    }
    return (
      <div className="rounded-2xl bg-[#eaf0ff] p-4 ring-1 ring-blue-100" style={{ backgroundImage: "radial-gradient(rgba(37,99,235,0.14) 1px, transparent 1px)", backgroundSize: "18px 18px" }}>
        {layout.pages.map((page, i) => (
          <div key={page.id} className={i < layout.pages.length - 1 ? "mb-6" : ""}>
            {layout.pages.length > 1 && (
              <div className="mb-2 text-center">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-[11px] font-medium text-slate-600 shadow-sm ring-1 ring-slate-200">
                  <FiFile size={12} className="text-blue-600" /> Page {i + 1} of {layout.pages.length}
                </span>
              </div>
            )}
            <BuilderCanvas readOnly page={page} pageSize={layout.pageSize || "A4"} zoom={1} />
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="w-full font-['outfit']">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_8px_30px_-12px_rgba(16,71,213,0.15)] sm:p-6">
        {/* Header band */}
        <div className="relative mb-5 overflow-hidden rounded-2xl bg-linear-to-r from-[#EEF3FF] via-white to-[#E6EEFF] p-4 ring-1 ring-inset ring-blue-100 sm:p-5">
          <span aria-hidden className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-blue-400/15 blur-2xl" />
          <span aria-hidden className="pointer-events-none absolute -bottom-20 left-1/3 h-40 w-40 rounded-full bg-indigo-400/10 blur-2xl" />

          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                aria-label="Back to Templates"
                onClick={goBack}
                className={`grid size-11 shrink-0 cursor-pointer place-items-center rounded-xl bg-white text-slate-600 shadow-sm ring-1 ring-slate-200 transition hover:bg-slate-50 hover:text-blue-600 ${focusRing}`}
              >
                <FiArrowLeft size={18} />
              </button>
              <div className="min-w-0">
                <h2 className="m-0 text-xl font-semibold tracking-wide text-slate-900 sm:text-2xl">Template Detail</h2>
                <p className="m-0 mt-1 truncate text-sm text-slate-500" title={layout?.name}>
                  {layout ? (
                    <>
                      <span className="font-semibold text-slate-700">{layout.name}</span>
                      {` · ${layout.pageSize || "A4"} · ${layout.pages.length} ${layout.pages.length === 1 ? "page" : "pages"}`}
                    </>
                  ) : (
                    "Read-only preview of the sheet."
                  )}
                </p>
              </div>
            </div>

            {layout && (
              <div className="flex items-center gap-2.5">
                <DownloadMenu downloading={downloading} onDownload={handleDownload} />
                <button
                  type="button"
                  onClick={() => navigate(`/app/custom-design/edit/${id}`)}
                  className={`inline-flex h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-linear-to-r from-[#1047D5] to-[#3969FE] px-5 text-sm font-semibold text-white shadow-lg shadow-blue-600/30 transition hover:-translate-y-0.5 hover:brightness-110 sm:flex-none ${focusRing}`}
                >
                  <FiEdit2 size={15} /> Edit
                </button>
                <button
                  type="button"
                  aria-label="Delete template"
                  title="Delete"
                  onClick={() => setDeleteOpen(true)}
                  className={`grid size-11 shrink-0 cursor-pointer place-items-center rounded-xl border border-rose-100 bg-white text-rose-500 shadow-sm transition hover:bg-rose-50 hover:text-rose-600 ${focusRing}`}
                >
                  <FiTrash2 size={16} />
                </button>
              </div>
            )}
          </div>
        </div>

        {renderBody()}
      </div>

      <DeleteModal
        isOpen={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={confirmDelete}
        title="Delete Template"
        description="Are you sure you want to delete"
        itemName={layout?.name}
        isLoading={deleting}
        confirmText="Delete"
      />
    </div>
  );
};

export default TemplateDetail;