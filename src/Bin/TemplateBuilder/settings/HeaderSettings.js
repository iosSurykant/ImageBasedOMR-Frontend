import React from "react";
import { Block, Field, TextInput, OptionCard, Bar, UploadRow, CheckRow, AddButton } from "./FormControls";
import { HEADER_STYLES, DEFAULT_HEADER_FIELDS, newFieldId } from "../builderConfig";
import { C } from "../builderStyles";

const Style1Thumb = () => (
  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
    <span style={{ width: 14, height: 14, borderRadius: 3, backgroundColor: "#bcd0f7", flexShrink: 0 }} />
    <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 3 }}>
      <Bar color="#94a3b8" h={4} />
      <Bar w="70%" />
    </div>
    <span style={{ width: 9, height: 12, backgroundColor: "#cbd5e1", flexShrink: 0 }} />
  </div>
);

const Style2Thumb = () => (
  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
    <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 3 }}>
      <Bar /><Bar /><Bar />
    </div>
    <span style={{ width: 9, height: 14, backgroundColor: "#cbd5e1", flexShrink: 0 }} />
  </div>
);

const HeaderSettings = ({ config, onChange }) => {
  const style2 = config.style === "style2";
  const fields = config.fields || DEFAULT_HEADER_FIELDS;
  const setField = (id, patch) => onChange({ fields: fields.map((f) => (f.id === id ? { ...f, ...patch } : f)) });
  const addField = () => onChange({ fields: [...fields, { id: newFieldId(), label: "", enabled: true, custom: true }] });

  return (
    <>
      <Block title="Header Preset">
        <div role="radiogroup" aria-label="Header preset" style={{ display: "flex", gap: 14 }}>
          <OptionCard radio selected={!style2} label={HEADER_STYLES[0].label} onClick={() => onChange({ style: "style1" })}>
            <Style1Thumb />
          </OptionCard>
          <OptionCard radio selected={style2} label={HEADER_STYLES[1].label} onClick={() => onChange({ style: "style2" })}>
            <Style2Thumb />
          </OptionCard>
        </div>
      </Block>

      {!style2 && (
        <>
          <Block title="Institute Logo">
            <UploadRow label="Upload Logo" value={config.logo} onChange={(logo) => onChange({ logo })} />
          </Block>
          <Block>
            <Field label="Institute Name" htmlFor="tb-header-title">
              <TextInput id="tb-header-title" value={config.title || ""} maxLength={60} placeholder="e.g. Sharda University" onChange={(title) => onChange({ title })} />
            </Field>
            <Field label="Exam Title" htmlFor="tb-header-subtitle">
              <TextInput id="tb-header-subtitle" value={config.subtitle || ""} maxLength={80} placeholder="e.g. Faculty of Engineering" onChange={(subtitle) => onChange({ subtitle })} />
            </Field>
            <Field label="Subtitle / Faculty" htmlFor="tb-header-exam">
              <TextInput id="tb-header-exam" value={config.examTitle || ""} maxLength={80} placeholder="e.g. Semester Examination 2026" onChange={(examTitle) => onChange({ examTitle })} />
            </Field>
          </Block>
        </>
      )}

      <Block title="Barcode">
        <UploadRow label="Upload Barcode" value={config.barcodeImage} onChange={(barcodeImage) => onChange({ barcodeImage })} />
      </Block>

      {style2 && (
        <Block title="Information Fields">
          {fields.map((f) =>
            f.custom ? (
              <div key={f.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "3px 0" }}>
                <input type="checkbox" aria-label="Show field" checked={f.enabled} onChange={(e) => setField(f.id, { enabled: e.target.checked })} style={{ width: 16, height: 16, accentColor: C.primary, margin: 0 }} />
                <TextInput value={f.label} maxLength={30} placeholder="Field name" onChange={(label) => setField(f.id, { label })} />
              </div>
            ) : (
              <CheckRow key={f.id} label={f.label} checked={f.enabled} onChange={(enabled) => setField(f.id, { enabled })} />
            )
          )}
          <div style={{ marginTop: 10 }}>
            <AddButton onClick={addField} />
          </div>
        </Block>
      )}
    </>
  );
};

export default HeaderSettings;