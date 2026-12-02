import React, { useCallback, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "react-hot-toast";
import { FiAlertTriangle, FiArrowLeft, FiRefreshCw } from "react-icons/fi";
import useTemplateBuilder, { MIN_ZOOM, MAX_ZOOM } from "./hooks/useTemplateBuilder";
import BuilderToolbar from "./components/BuilderToolbar";
import PagesPanel, { PageSwitcher } from "./components/PagesPanel";
import BuilderCanvas from "./components/BuilderCanvas";
import PropertiesPanel from "./components/PropertiesPanel";
import { getPageSize } from "./builderConfig";
import { PAGE_BASE_WIDTH } from "./builderStyles";
import { downloadPage } from "./exportPagePng";

/**
 * Custom-Design > Template Builder
 *   /app/custom-design/create       new template
 *   /app/custom-design/edit/:id     edit an existing one
 *
 * Wide screens: canvas + 320px properties column.
 * Tablet / mobile: properties drop below the canvas, the size list becomes a strip.
 */

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";

// Shared shell: rounded card with a thin brand accent on top
const Shell = ({ children }) => (
  <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_8px_30px_-12px_rgba(16,71,213,0.18)]">
    <span aria-hidden className="absolute inset-x-0 top-0 z-10 h-1 bg-linear-to-r from-[#1047D5] via-[#3969FE] to-sky-400" />
    {children}
  </div>
);

const TemplateBuilder = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const b = useTemplateBuilder(id);

  // size of the canvas scroll area, reported by BuilderCanvas, used by "Fit Page"
  const area = useRef({ w: 0, h: 0 });
  const onMeasure = useCallback((w, h) => {
    area.current = { w, h };
  }, []);

  const fitFor = (sizeValue) => {
    const { w, h } = area.current;
    if (!w || !h) return;
    const size = getPageSize(sizeValue);
    const k = size.w / 210; // how much bigger than A4 this sheet is drawn
    const baseHeight = (PAGE_BASE_WIDTH * size.h) / size.w;
    const fit = Math.min((w - 48) / (PAGE_BASE_WIDTH * k), (h - 80) / (baseHeight * k));
    b.setZoom(Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Math.floor(fit * 100) / 100)));
  };
  const fitPage = () => fitFor(b.layout.pageSize);
  const changeSize = (value) => {
    b.setPageSize(value);
    fitFor(value);
  };

  // saves the page that is open on the canvas at real paper size (300 DPI)
  const [downloading, setDownloading] = useState(false);
  const handleDownload = async (format = "png") => {
    if (!b.activePage || downloading) return;
    setDownloading(true);
    try {
      const size = b.layout.pageSize || "A4";
      const number = b.layout.pages.findIndex((p) => p.id === b.activePage.id) + 1;
      const safeName = (b.layout.name || "omr-sheet").trim().replace(/[^\w-]+/g, "_");
      await downloadPage(b.activePage, size, `${safeName}_${size}_page${number}`, format);
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || "Could not create the file");
    } finally {
      setDownloading(false);
    }
  };

  const goBack = () => {
    if (b.dirty && !window.confirm("You have unsaved changes. Leave without saving?")) return;
    navigate("/app/custom-design");
  };

  const handleSave = async () => {
    if (!b.layout.name.trim()) {
      // react-hot-toast has no toast.warning, so use the base toast with an icon
      toast("Please enter a template name", { icon: "⚠️" });
      document.getElementById("tb-template-name")?.focus();
      return;
    }
    const saved = await b.save();
    if (saved) navigate("/app/custom-design"); // saved: back to the Template List
  };

  const renderBody = () => {
    if (b.loading) {
      return (
        <Shell>
          <div role="status" aria-label="Loading template" className="p-5 pt-6">
            <div className="mb-4 flex items-center gap-3">
              <div className="h-11 w-56 animate-pulse rounded-xl bg-slate-100" />
              <div className="ml-auto h-11 w-32 animate-pulse rounded-xl bg-slate-100" />
            </div>
            <div className="grid gap-4 min-[1100px]:grid-cols-[minmax(0,1fr)_320px]">
              <div className="h-[460px] animate-pulse rounded-2xl bg-slate-50" />
              <div className="h-[460px] animate-pulse rounded-2xl bg-slate-50 max-[1099px]:hidden" />
            </div>
            <p className="m-0 mt-4 flex items-center justify-center gap-2 text-sm text-slate-400">
              <span className="size-4 animate-spin rounded-full border-2 border-blue-200 border-t-blue-600 motion-reduce:animate-none" />
              Loading template...
            </p>
          </div>
        </Shell>
      );
    }

    if (b.error) {
      return (
        <Shell>
          <div role="alert" className="flex flex-col items-center gap-3 px-4 py-16 text-center">
            <span className="grid size-12 place-items-center rounded-full bg-rose-50 text-rose-500">
              <FiAlertTriangle size={22} />
            </span>
            <div>
              <p className="m-0 text-base font-semibold text-slate-800">Couldn't load the template</p>
              <p className="m-0 mt-1 text-sm text-slate-500">{b.error}</p>
            </div>
            <div className="mt-1 flex flex-wrap justify-center gap-2.5">
              <button
                type="button"
                onClick={b.reload}
                className={`inline-flex items-center gap-2 rounded-xl bg-linear-to-r from-[#1047D5] to-[#3969FE] px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-600/25 transition hover:brightness-110 cursor-pointer ${focusRing}`}
              >
                <FiRefreshCw size={15} /> Try again
              </button>
              <button
                type="button"
                onClick={goBack}
                className={`inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-50 cursor-pointer ${focusRing}`}
              >
                <FiArrowLeft size={15} /> Back to Templates
              </button>
            </div>
          </div>
        </Shell>
      );
    }

    const pageSize = b.layout.pageSize || "A4";

    return (
      <div className="flex flex-col gap-3">
        <BuilderToolbar
          name={b.layout.name}
          onNameChange={b.setName}
          onBack={goBack}
          showGrid={b.showGrid}
          onToggleGrid={b.toggleGrid}
          zoom={b.zoom}
          onZoomIn={b.zoomIn}
          onZoomOut={b.zoomOut}
          onFit={fitPage}
          previewMode={b.previewMode}
          onTogglePreview={b.togglePreview}
          dirty={b.dirty}
          isNew={!b.layout.id}
          saving={b.saving}
          onSave={handleSave}
          downloading={downloading}
          onDownload={handleDownload}
        />

        <Shell>
          <div className={`grid pt-1 ${b.previewMode ? "grid-cols-1" : "grid-cols-1 min-[1100px]:grid-cols-[minmax(0,1fr)_320px]"}`}>
            <div className="min-w-0">
              <BuilderCanvas
                page={b.activePage}
                pageSize={pageSize}
                selectedSectionId={b.selectedSection?.id}
                onSelectSection={b.selectSection}
                zoom={b.zoom}
                onZoomIn={b.zoomIn}
                onZoomOut={b.zoomOut}
                showGrid={b.showGrid}
                readOnly={b.previewMode}
                onMeasure={onMeasure}
                floating={!b.previewMode && <PagesPanel pageSize={pageSize} onSizeChange={changeSize} />}
              />
              {!b.previewMode && (
                <div>
                  <PageSwitcher pages={b.layout.pages} activePageId={b.activePage?.id} onSelect={b.selectPage} onAdd={b.addPage} onRemove={b.removePage} />
                </div>
              )}
            </div>

            {!b.previewMode && (
              <div>
                <PropertiesPanel section={b.selectedSection} pageSize={pageSize} onChange={b.updateSectionConfig} />
              </div>
            )}
          </div>
        </Shell>
      </div>
    );
  };

  return <div className="w-full px-3 pb-4 pt-3 font-['outfit']">{renderBody()}</div>;
};

export default TemplateBuilder;