import React from "react";
import HeaderSettings from "../settings/HeaderSettings";
import ExamInfoSettings from "../settings/ExamInfoSettings";
import OmrSettings from "../settings/OmrSettings";
import FooterSettings from "../settings/FooterSettings";
import { SECTION_LABELS, SECTION_TYPES } from "../builderConfig";
import { C } from "../builderStyles";

const SETTINGS = {
  [SECTION_TYPES.HEADER]: HeaderSettings,
  [SECTION_TYPES.EXAM_INFO]: ExamInfoSettings,
  [SECTION_TYPES.OMR]: OmrSettings,
  [SECTION_TYPES.FOOTER]: FooterSettings,
};

/** Right column: "SECTION PROPERTIES" with a purple chip naming the selected section. */
const PropertiesPanel = ({ section, onChange, pageSize }) => {
  const Settings = section ? SETTINGS[section.type] : null;

  return (
    <aside className="tb-props" aria-label="Section properties" style={{ backgroundColor: "#fff", borderLeft: `1px solid ${C.panelLine}`, minWidth: 0 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, padding: "12px 14px", borderBottom: `1px solid ${C.panelLine}` }}>
        <span style={{ fontSize: 12, fontWeight: 700, color: "#475569", letterSpacing: 0.4, textTransform: "uppercase" }}>Section Properties</span>
        {section && (
          <span style={{ fontSize: 10, fontWeight: 500, color: C.purple, backgroundColor: C.purpleBg, borderRadius: 3, padding: "2px 8px", whiteSpace: "nowrap" }}>
            {SECTION_LABELS[section.type]}
          </span>
        )}
      </div>

      {Settings ? (
        // key resets local state (e.g. the selected exam field) when another section is picked
        <Settings key={section.id} pageSize={pageSize} config={section.config} onChange={(patch) => onChange(section.id, { ...patch, configured: true })} />
      ) : (
        <div style={{ padding: 14, fontSize: 13, color: C.faint }}>Click a section on the page to edit its properties.</div>
      )}
    </aside>
  );
};

export default PropertiesPanel;