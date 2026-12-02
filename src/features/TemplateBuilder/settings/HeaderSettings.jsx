import React from "react";
import { HEADER_STYLES, DEFAULT_HEADER_FIELDS } from "../builderConfig";
import { Block, OptionCards, TextField, ImagePicker, inputCls } from "./FormControls";

const HeaderSettings = ({ config, onChange }) => {
  const style = config.style === "style2" ? "style2" : "style1";
  const fields = config.fields || DEFAULT_HEADER_FIELDS;
  const setField = (id, patch) => onChange({ fields: fields.map((f) => (f.id === id ? { ...f, ...patch } : f)) });

  return (
    <>
      <Block title="Header Preset">
        <OptionCards label="Header preset" value={style} options={HEADER_STYLES} onChange={(v) => onChange({ style: v })} />
      </Block>

      {style === "style1" ? (
        <Block title="Header Content">
          <TextField label="Institute name / title" value={config.title} placeholder="Institute Name / Title" onChange={(v) => onChange({ title: v })} />
          <TextField label="Exam name" value={config.subtitle} placeholder="Exam name" onChange={(v) => onChange({ subtitle: v })} />
          <TextField label="Session" value={config.examTitle} placeholder="Session Year" onChange={(v) => onChange({ examTitle: v })} />
          <ImagePicker label="Logo" value={config.logo} onChange={(v) => onChange({ logo: v })} />
        </Block>
      ) : (
        <Block title="Fields students fill in">
          <div className="flex flex-col gap-2.5">
            {fields.map((f) => (
              <div key={f.id} className="flex items-center gap-2.5 rounded-xl bg-slate-50/70 p-1.5 pl-3 ring-1 ring-slate-100">
                <input
                  type="checkbox"
                  aria-label={`Show ${f.label}`}
                  checked={!!f.enabled}
                  onChange={(e) => setField(f.id, { enabled: e.target.checked })}
                  className="size-4 shrink-0 accent-blue-600"
                />
                <input
                  className={`${inputCls} !h-9 !border-transparent !bg-white`}
                  aria-label={`Label of ${f.label}`}
                  value={f.label}
                  maxLength={40}
                  onChange={(e) => setField(f.id, { label: e.target.value })}
                />
              </div>
            ))}
          </div>
        </Block>
      )}

      <Block title="Barcode">
        <ImagePicker label="Barcode image" value={config.barcodeImage} onChange={(v) => onChange({ barcodeImage: v })} />
        <p className="m-0 text-[11px] text-slate-500">Leave empty to print a sample barcode.</p>
      </Block>
    </>
  );
};

export default HeaderSettings;