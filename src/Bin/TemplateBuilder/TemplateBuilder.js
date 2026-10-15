import React, { useCallback, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import useTemplateBuilder, { MIN_ZOOM, MAX_ZOOM } from "./hooks/useTemplateBuilder";
import BuilderToolbar from "./components/BuilderToolbar";
import PagesPanel, { PageSwitcher } from "./components/PagesPanel";
import BuilderCanvas from "./components/BuilderCanvas";
import PropertiesPanel from "./components/PropertiesPanel";
import { getPageSize } from "./builderConfig";
import { downloadPage } from "./exportPagePng";
import { C, S, FONT, PAGE_BASE_WIDTH } from "./builderStyles";

// Desktop: canvas + 320px properties column.
// Tablet / mobile: properties drop below the canvas, the size list becomes a strip.
const LAYOUT_CSS = `
  .tb-box { display: grid; grid-template-columns: minmax(0, 1fr) 320px; border: 1px solid ${C.panelLine}; border-radius: 6px; overflow: hidden; background: #fff; }
  .tb-box.tb-wide { grid-template-columns: minmax(0, 1fr); }
  @media (max-width: 1099px) {
    .tb-box { grid-template-columns: minmax(0, 1fr); }
    .tb-props { border-left: none !important; border-top: 1px solid ${C.panelLine}; }
  }
  @media (max-width: 767px) {
    .tb-pages { position: static !important; width: 100% !important; box-shadow: none !important; }
    .tb-size-list { flex-direction: row !important; overflow-x: auto !important; max-height: none !important; }
    .tb-size-list button { width: 64px !important; flex: 0 0 64px !important; }
  }
`;

/**
 * Custom-Design > Template Builder
 *   /app/custom-design/create       new template
 *   /app/custom-design/edit/:id     edit an existing one
 */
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
  // format: "png" | "jpeg" | "pdf"
  const [downloading, setDownloading] = useState(false);
  const handleDownload = async (format = "png") => {
    if (!b.activePage || downloading) return;
    setDownloading(true);
    try {
      const size = b.layout.pageSize || "A4";
      const number = b.layout.pages.findIndex((p) => p.id === b.activePage.id) + 1;
      const safeName = (b.layout.name || "omr-sheet").trim().replace(/[^\w-]+/g, "_");

      // the scanner JSON is not shown or downloaded: it only goes to the server when the template is saved
      if (format === "json") return;

      await downloadPage(b.activePage, size, `${safeName}_${size}_page${number}`, format);
    } catch (err) {
      toast.error(err?.message || "Could not create the file");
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
      toast.warning("Please enter a template name");
      document.getElementById("tb-template-name")?.focus();
      return;
    }
    const saved = await b.save();
    // saved: back to the Template List
    if (saved) navigate("/app/custom-design");
  };

  const renderBody = () => {
    if (b.loading) {
      return (
        <div className="text-center py-5" role="status">
          <div className="spinner-border text-primary" />
          <span className="sr-only">Loading template...</span>
        </div>
      );
    }

    if (b.error) {
      return (
        <div role="alert" className="text-center py-5">
          <div style={{ fontSize: 16, fontWeight: 700, color: C.text }}>Couldn't load the template</div>
          <div style={{ fontSize: 13, color: C.muted, margin: "6px 0 16px" }}>{b.error}</div>
          <button type="button" style={{ ...S.btnPrimary, marginRight: 8 }} onClick={b.reload}>Try again</button>
          <button type="button" style={S.btnGhost} onClick={goBack}>Back to Templates</button>
        </div>
      );
    }

    const pageSize = b.layout.pageSize || "A4";

    return (
      <>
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

        <div className={`tb-box${b.previewMode ? " tb-wide" : ""}`}>
          <div style={{ minWidth: 0 }}>
            <BuilderCanvas
              page={b.activePage}
              pageSize={pageSize}
              selectedSectionId={b.selectedSection?.id}
              onSelectSection={b.selectSection}
              zoom={b.zoom}
              showGrid={b.showGrid}
              readOnly={b.previewMode}
              onMeasure={onMeasure}
              floating={!b.previewMode && <PagesPanel pageSize={pageSize} onSizeChange={changeSize} />}
            />
            {!b.previewMode && (
              <PageSwitcher pages={b.layout.pages} activePageId={b.activePage?.id} onSelect={b.selectPage} onAdd={b.addPage} onRemove={b.removePage} />
            )}
          </div>

          {!b.previewMode && <PropertiesPanel section={b.selectedSection} pageSize={pageSize} onChange={b.updateSectionConfig} />}
        </div>
      </>
    );
  };

  return (
    <div className="container-fluid pt-3 pb-4" style={{ fontFamily: FONT }}>
      <style>{LAYOUT_CSS}</style>

      <div className="mb-3">
      </div>

      {renderBody()}
    </div>
  );
};

export default TemplateBuilder;