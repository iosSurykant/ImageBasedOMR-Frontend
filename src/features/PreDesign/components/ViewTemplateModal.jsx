import React from "react";
import { RxCross2 } from "react-icons/rx";
import { LuLayoutTemplate } from "react-icons/lu";
import ModalShell from "./ModalShell";
import OmrPreview from "./OmrPreview";
import { WIDE_MODAL, ghostBtn, iconBadge, modalHead, previewFrame } from "../pdUi";

const Row = ({ label, value }) => (
  <div className="flex items-start justify-between gap-3 border-b border-slate-100 py-2.5 text-[13px] last:border-0">
    <span className="shrink-0 text-slate-500">{label}</span>
    <span className="min-w-0 break-words text-right font-semibold text-slate-800">{value}</span>
  </div>
);

const ViewTemplateModal = ({ item, templateLabel, onClose }) => {
  if (!item) return null;

  const desc = item.fields?.length ? item.fields.join(", ") : "-";

  return (
    <ModalShell label={`${item.name} template`} onClose={onClose} maxWidth={WIDE_MODAL}>
      <div className={modalHead}>
        <div className="flex min-w-0 items-center gap-3">
          <span className={iconBadge}>
            <LuLayoutTemplate size={18} />
          </span>
          <div className="min-w-0">
            <div className="truncate text-base font-semibold text-slate-900">{item.name}</div>
            <div className="text-xs text-slate-500">Template Id: {item.id}</div>
          </div>
        </div>
        <button type="button" onClick={onClose} className={`${ghostBtn} !px-4 !py-2 !text-xs`}>
          <RxCross2 /> Close
        </button>
      </div>

      <div className="flex flex-wrap gap-5 p-5">
        <div className={`${previewFrame} flex flex-[1_1_360px] justify-center !p-4`}>
          <div className="aspect-[200/280] w-full max-w-[480px] bg-white shadow-[0_8px_24px_rgba(15,23,42,0.15)]">
            <OmrPreview src={item.imgUrl} alt={`${item.id} full preview`} />
          </div>
        </div>

        <div className="flex-[1_1_220px] self-start rounded-2xl border border-slate-200 bg-white p-4">
          <div className="mb-1 flex items-center gap-2 text-sm font-semibold text-slate-900">
            <span aria-hidden className="h-3.5 w-1 rounded-full bg-linear-to-b from-[#1047D5] to-[#3969FE]" />
            Template details
          </div>
          <Row label="Template ID" value={item.id} />
          <Row label="Institute" value={item.name} />
          <Row label="Description" value={desc} />
          <Row label="Template" value={templateLabel || item.templateId || "-"} />
          <Row label="Questions" value={`1-${item.questions}`} />
        </div>
      </div>
    </ModalShell>
  );
};

export default ViewTemplateModal;