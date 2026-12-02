import React, { useState } from "react";
import { SECTION_LABELS } from "../builderConfig";

const Tag = ({ text }) => (
  <span className="absolute left-[6px] top-[5px] z-[2] rounded-[3px] bg-emerald-500 px-[6px] py-px text-[8px] font-semibold leading-[1.3] text-white shadow-sm">{text}</span>
);
const SectionBlock = ({ section, selected, onSelect, weight, readOnly = false, children }) => {
  const [hover, setHover] = useState(false);
  const label = SECTION_LABELS[section.type];
  const flex = { flex: `${weight} 1 0` }; // dynamic: the weight decides how tall the zone is

  if (readOnly) {
    return (
      <div style={flex} className="relative min-h-0 overflow-hidden">
        {children}
      </div>
    );
  }

  const empty = section.config.configured === false;
  const border = selected ? "border-solid border-emerald-500" : empty || hover ? "border-dashed border-emerald-500" : "border-transparent";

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
      style={flex}
      className={`relative min-h-0 cursor-pointer overflow-hidden border-[1.5px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-emerald-500 ${border} ${
        empty ? "bg-emerald-500/[0.13] hover:bg-emerald-500/[0.2]" : selected ? "bg-emerald-500/[0.04]" : "bg-transparent"
      }`}
    >
      {(empty || selected || hover) && <Tag text={label} />}
      {empty && (
        <span className="pointer-events-none absolute inset-0 grid place-items-center text-[11px] font-medium text-emerald-700/70">Click to set up</span>
      )}
      {!empty && <div className="h-full">{children}</div>}
    </div>
  );
};

export default SectionBlock;