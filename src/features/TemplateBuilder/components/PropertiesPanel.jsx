import React from "react";
import { FiSliders, FiMousePointer } from "react-icons/fi";
import HeaderSettings from "../settings/HeaderSettings";
import ExamInfoSettings from "../settings/ExamInfoSettings";
import OmrSettings from "../settings/OmrSettings";
import FooterSettings from "../settings/FooterSettings";
import { SECTION_LABELS, SECTION_TYPES } from "../builderConfig";

const SETTINGS = {
  [SECTION_TYPES.HEADER]: HeaderSettings,
  [SECTION_TYPES.EXAM_INFO]: ExamInfoSettings,
  [SECTION_TYPES.OMR]: OmrSettings,
  [SECTION_TYPES.FOOTER]: FooterSettings,
};
const PropertiesPanel = ({ section, onChange, pageSize }) => {
  const Settings = section ? SETTINGS[section.type] : null;

  return (
    <aside
      aria-label="Section properties"
      className="min-w-0 border-t border-slate-200 bg-white min-[1100px]:max-h-[calc(max(520px,100vh_-_270px)_+_46px)] min-[1100px]:overflow-y-auto min-[1100px]:border-l min-[1100px]:border-t-0"
    >
      <div className="sticky top-0 z-[1] flex items-center justify-between gap-2 border-b border-slate-100 bg-linear-to-r from-[#F4F7FF] to-white px-4 py-3">
        <span className="flex items-center gap-2.5 text-xs font-bold uppercase tracking-wider text-slate-700">
          <span className="grid size-8 place-items-center rounded-lg bg-blue-50 text-blue-600"><FiSliders size={15} /></span>
          Section Properties
        </span>
        {section && (
          <span className="whitespace-nowrap rounded-full bg-violet-50 px-2.5 py-1 text-[10px] font-semibold text-violet-700 ring-1 ring-inset ring-violet-200">
            {SECTION_LABELS[section.type]}
          </span>
        )}
      </div>

      {Settings ? (
        // key resets local state when another section is picked
        <Settings key={section.id} pageSize={pageSize} config={section.config} onChange={(patch) => onChange(section.id, { ...patch, configured: true })} />
      ) : (
        <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
          <span className="grid size-12 place-items-center rounded-full bg-slate-100 text-slate-400"><FiMousePointer size={20} /></span>
          <p className="m-0 text-[13px] leading-5 text-slate-500">Click a section on the page to edit its properties.</p>
        </div>
      )}
    </aside>
  );
};

export default PropertiesPanel;