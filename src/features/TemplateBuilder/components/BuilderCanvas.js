import React, { useEffect, useRef } from "react";
import SectionBlock from "./SectionBlock";
import { HeaderPreview, ExamInfoPreview, OmrGridPreview, FooterPreview } from "./SectionPreviews";
import { SECTION_TYPES, getPageSize } from "../builderConfig";
import { C, PAGE_BASE_WIDTH } from "../builderStyles";

// how much of the page height each section gets (relative weights)
export const WEIGHTS = { header: 1.2, examInfo: 2.6, omr: 5.4, footer: 1.1 };

const PREVIEWS = {
  [SECTION_TYPES.HEADER]: HeaderPreview,
  [SECTION_TYPES.EXAM_INFO]: ExamInfoPreview,
  [SECTION_TYPES.OMR]: OmrGridPreview,
  [SECTION_TYPES.FOOTER]: FooterPreview,
};

const corner = (pos) => ({ position: "absolute", width: 12, height: 12, backgroundColor: "#000", ...pos });

// dotted grid like the Figma canvas
const GRID_BG = {
  backgroundImage: `radial-gradient(${C.dot} 1.8px, transparent 2px)`,
  backgroundSize: "42px 42px",
  backgroundPosition: "12px 12px",
};


const BuilderCanvas = ({ page, selectedSectionId, onSelectSection, zoom = 1, showGrid = false, readOnly = false, pageSize = "A4", onMeasure, floating = null }) => {
  const scroller = useRef(null);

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
  // A4 is drawn PAGE_BASE_WIDTH wide; every other sheet is scaled by its real width,
  // so the questions, bubbles and text grow with the sheet (A5 smallest, A2 largest).
  const scale = zoom * (size.w / 210);
  const baseHeight = (PAGE_BASE_WIDTH * size.h) / size.w;
  const editor = !!onMeasure; // the editor passes onMeasure; Template Detail does not

  return (
    <div style={{ position: "relative", borderRadius: editor ? 0 : 10, backgroundColor: C.canvasBg, ...(showGrid ? GRID_BG : null) }}>
      {floating}
      <div
        ref={scroller}
        style={{
          overflow: "auto",
          padding: editor ? "36px 24px 16px" : 16,
          ...(editor ? { height: "calc(100vh - 270px)", minHeight: 520 } : null),
        }}
      >
        {/* box that reserves the scaled size so the scroll area is correct */}
        <div style={{ width: PAGE_BASE_WIDTH * scale, height: baseHeight * scale, margin: "0 auto" }}>
          <div
            style={{
              position: "relative",
              width: PAGE_BASE_WIDTH,
              aspectRatio: `${size.w} / ${size.h}`,
              backgroundColor: "#fff",
              boxShadow: "0 2px 12px rgba(15, 23, 42, 0.10)",
              transform: `scale(${scale})`,
              transformOrigin: "top left",
              padding: "26px 28px",
              display: "flex",
              flexDirection: "column",
              gap: 6,
            }}
          >
            {/* scanner corner marks */}
            <span style={corner({ top: 12, left: 12 })} />
            <span style={corner({ top: 12, right: 12 })} />
            <span style={corner({ bottom: 12, left: 12 })} />
            <span style={corner({ bottom: 12, right: 12 })} />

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
          <div style={{ textAlign: "center", fontSize: 11, color: C.muted, marginTop: 10 }}>
            {size.label} &nbsp;|&nbsp; {size.mm} mm
          </div>
        )}
      </div>
    </div>
  );
};

export default BuilderCanvas;