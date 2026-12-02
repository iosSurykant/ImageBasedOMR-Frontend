import React, { useEffect, useRef } from "react";
import SectionBlock from "./SectionBlock";
import { HeaderPreview, ExamInfoPreview, OmrGridPreview, FooterPreview } from "./SectionPreviews";
import { SECTION_TYPES, getPageSize } from "../builderConfig";
import { PAGE_BASE_WIDTH } from "../builderStyles";
export const WEIGHTS = { header: 1.2, examInfo: 2.6, omr: 5.4, footer: 1.1 };

const PREVIEWS = {
  [SECTION_TYPES.HEADER]: HeaderPreview,
  [SECTION_TYPES.EXAM_INFO]: ExamInfoPreview,
  [SECTION_TYPES.OMR]: OmrGridPreview,
  [SECTION_TYPES.FOOTER]: FooterPreview,
};
const GRID_BG = {
  backgroundImage: "radial-gradient(#9db4ee 1.8px, transparent 2px)",
  backgroundSize: "42px 42px",
  backgroundPosition: "12px 12px",
};
// light blue backdrop with a fine dot texture, so the white sheet stands out
const DOT_BG = {
  backgroundImage: "radial-gradient(rgba(37,99,235,0.14) 1px, transparent 1px)",
  backgroundSize: "18px 18px",
};
const MARK = "absolute h-[12px] w-[12px] bg-black";

const BuilderCanvas = ({ page, selectedSectionId, onSelectSection, zoom = 1, showGrid = false, readOnly = false, pageSize = "A4", onMeasure, floating = null, onZoomIn, onZoomOut }) => {
  const scroller = useRef(null);

  // Alt + mouse wheel: up = zoom in, down = zoom out (plain wheel still scrolls the page)
  const zoomFns = useRef({});
  useEffect(() => {
    zoomFns.current = { zoomIn: onZoomIn, zoomOut: onZoomOut };
  });
  const hasPage = !!page;
  useEffect(() => {
    const el = scroller.current;
    if (!el) return undefined;
    const onWheel = (e) => {
      if (!e.altKey) return;
      e.preventDefault();
      const dy = e.deltaY || e.deltaX; // some systems report Alt + wheel on the X axis
      if (dy < 0) zoomFns.current.zoomIn?.();
      else if (dy > 0) zoomFns.current.zoomOut?.();
    };
    el.addEventListener("wheel", onWheel, { passive: false }); // passive:false so preventDefault works
    return () => el.removeEventListener("wheel", onWheel);
  }, [hasPage]);

  useEffect(() => {
    const el = scroller.current;
    if (!onMeasure || !el) return undefined;
    const report = () => onMeasure(el.clientWidth, el.clientHeight);
    report();
    if (typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(report);
    ro.observe(el);
    return () => ro.disconnect();
  }, [onMeasure]);

  if (!page) return null;

  const size = getPageSize(pageSize);
  const scale = zoom * (size.w / 210);
  const baseHeight = (PAGE_BASE_WIDTH * size.h) / size.w;
  const editor = !!onMeasure; // the editor passes onMeasure; Template Detail does not

  return (
    <div className={`relative bg-[#eaf0ff] ${editor ? "" : "rounded-2xl ring-1 ring-blue-100"}`} style={showGrid ? GRID_BG : DOT_BG}>
      {floating}
      {/* sizes of this scroll area are used by "Fit Page" (padding: 24px sides, 36px top, 16px bottom). Keep them. */}
      <div ref={scroller} className={`overflow-auto ${editor ? "h-[calc(100vh-270px)] min-h-[520px] px-6 pb-4 pt-9" : "p-4"}`}>
        <div className="mx-auto" style={{ width: PAGE_BASE_WIDTH * scale, height: baseHeight * scale }}>
          <div
            className="relative flex origin-top-left flex-col gap-[6px] bg-white px-[28px] py-[26px] shadow-[0_8px_30px_rgba(15,23,42,0.18)] ring-1 ring-slate-200"
            style={{ width: PAGE_BASE_WIDTH, aspectRatio: `${size.w} / ${size.h}`, transform: `scale(${scale})` }}
          >
            <span className={`${MARK} left-[12px] top-[12px]`} />
            <span className={`${MARK} right-[12px] top-[12px]`} />
            <span className={`${MARK} bottom-[12px] left-[12px]`} />
            <span className={`${MARK} bottom-[12px] right-[12px]`} />

            {page.sections.map((section) => {
              const Preview = PREVIEWS[section.type];
              return (
                <SectionBlock
                  key={section.id}
                  section={section}
                  weight={WEIGHTS[section.type]}
                  readOnly={readOnly}
                  selected={section.id === selectedSectionId}
                  onSelect={() => onSelectSection && onSelectSection(section.id)}
                >
                  <Preview config={section.config} sheetScale={size.w / 210} />
                </SectionBlock>
              );
            })}
          </div>
        </div>

        {editor && (
          <div className="mt-2.5 text-center">
            <span className="inline-flex items-center rounded-full bg-white/90 px-3 py-1 text-[11px] font-medium text-slate-500 shadow-sm ring-1 ring-slate-200">
              {size.label} &nbsp;|&nbsp; {size.mm} mm
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

export default BuilderCanvas;