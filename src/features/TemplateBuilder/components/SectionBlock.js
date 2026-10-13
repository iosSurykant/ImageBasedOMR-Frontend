import React, { useState } from "react";
import { SECTION_LABELS } from "../builderConfig";
import { C } from "../builderStyles";

const tag = (text) => (
  <span
    style={{
      position: "absolute",
      top: 5,
      left: 6,
      zIndex: 2,
      backgroundColor: C.sectionTag,
      color: "#fff",
      fontSize: 8,
      fontWeight: 600,
      lineHeight: 1.3,
      padding: "1px 6px",
      borderRadius: 3,
    }}
  >
    {text}
  </span>
);

/**
 * One zone of the page, as in the Figma:
 *  - section not edited yet: green tinted zone with dashed border and a green tag
 *  - section with content: the preview only; hover shows the dashed outline + tag
 *  - selected: solid green outline + tag
 *  - readOnly (Template Detail / Preview Mode): just the printed content
 */
const SectionBlock = ({ section, selected, onSelect, weight, readOnly = false, children }) => {
  const [hover, setHover] = useState(false);
  const label = SECTION_LABELS[section.type];

  if (readOnly) {
    return <div style={{ position: "relative", flex: `${weight} 1 0`, minHeight: 0, overflow: "hidden" }}>{children}</div>;
  }

  const empty = section.config.configured === false;
  const outline = selected
    ? `1.5px solid ${C.sectionBorder}`
    : empty
    ? `1.5px dashed ${C.sectionBorder}`
    : hover
    ? `1.5px dashed ${C.sectionBorder}`
    : "1.5px solid transparent";

  return (
    <div
      role="button"
      tabIndex={0}
      aria-pressed={selected}
      aria-label={`${label} section`}
      onClick={onSelect}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect();
        }
      }}
      style={{
        position: "relative",
        flex: `${weight} 1 0`,
        minHeight: 0,
        overflow: "hidden",
        cursor: "pointer",
        backgroundColor: empty ? C.sectionBg : "transparent",
        outline: "none",
        border: outline,
        boxSizing: "border-box",
      }}
    >
      {(empty || selected || hover) && tag(label)}
      {!empty && <div style={{ height: "100%" }}>{children}</div>}
    </div>
  );
};

export default SectionBlock;