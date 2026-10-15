import React, { useState } from "react";
import { FiTrash2 } from "react-icons/fi";
import { Block, Field, TextInput, NumberInput, SelectInput, OptionCard, Bar, AddButton } from "./FormControls";
import { EXAM_COLUMN_OPTIONS, FIELD_TYPES, normalizeExamFields, newFieldId } from "../builderConfig";
import { C } from "../builderStyles";

const ColumnsThumb = ({ n }) => (
  <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
    {[0, 1, 2].map((r) => (
      <div key={r} style={{ display: "flex", gap: 2 }}>
        {Array.from({ length: n }, (_, c) => (
          <Bar key={c} h={5} color={r === 0 ? "#bcd0f7" : "#e2e8f0"} />
        ))}
      </div>
    ))}
  </div>
);

const summary = (f) => (f.type === "date" ? "Date \u2022 DD/MM/YYYY" : `${f.rows} Rows \u2022 ${f.cols} Columns`);

// parent gives this component key={section.id}, so the selected field resets per section
const ExamInfoSettings = ({ config, onChange }) => {
  const fields = normalizeExamFields(config.fields);
  const [selectedId, setSelectedId] = useState(fields[0]?.id || null);
  const current = fields.find((f) => f.id === selectedId) || fields[0] || null;
  const columns = config.columns || 3;

  const update = (id, patch) => onChange({ fields: fields.map((f) => (f.id === id ? { ...f, ...patch } : f)) });

  const add = () => {
    const field = { id: newFieldId(), label: `Field ${fields.length + 1}`, type: "bubbleGrid", rows: 10, cols: 5 };
    onChange({ fields: [...fields, field] });
    setSelectedId(field.id);
  };

  const remove = (id) => {
    const rest = fields.filter((f) => f.id !== id);
    onChange({ fields: rest });
    setSelectedId(rest[0]?.id || null);
  };

  const changeType = (f, type) => update(f.id, type === "date" ? { type, rows: 10, cols: 8 } : { type, rows: 10, cols: 5 });

  return (
    <>
      <Block title="Section Setting">
        <div role="radiogroup" aria-label="Columns" style={{ display: "flex", gap: 10 }}>
          {EXAM_COLUMN_OPTIONS.map((n) => (
            <OptionCard key={n} height={56} selected={columns === n} label={`${n} Columns`} onClick={() => onChange({ columns: n })}>
              <ColumnsThumb n={n} />
            </OptionCard>
          ))}
        </div>
      </Block>

      <Block title="Field" action={<AddButton onClick={add} />}>
        {fields.length === 0 && <div style={{ fontSize: 12, color: C.faint }}>No fields yet. Use Add to create one.</div>}
        {fields.map((f) => {
          const on = f.id === current?.id;
          return (
            <div
              key={f.id}
              role="button"
              tabIndex={0}
              aria-pressed={on}
              onClick={() => setSelectedId(f.id)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setSelectedId(f.id);
                }
              }}
              style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 8px", marginBottom: 4, borderRadius: 4, cursor: "pointer", border: `1px solid ${on ? "#d9dfea" : "transparent"}`, backgroundColor: "#fff", boxShadow: on ? "0 1px 4px rgba(15,23,42,.08)" : "none" }}
            >
              <span aria-hidden="true" style={{ color: C.faint, fontSize: 12, letterSpacing: -2, lineHeight: 1 }}>&#8942;&#8942;</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, color: C.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{f.label || "Untitled field"}</div>
                <div style={{ fontSize: 11, color: C.muted, marginTop: 1 }}>{summary(f)}</div>
              </div>
              {on && (
                <button
                  type="button"
                  aria-label={`Delete ${f.label}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    remove(f.id);
                  }}
                  style={{ background: "none", border: "none", color: C.danger, cursor: "pointer", padding: 4, display: "inline-flex" }}
                >
                  <FiTrash2 size={15} />
                </button>
              )}
            </div>
          );
        })}
      </Block>

      {current && (
        <Block title="Field Configuration">
          <Field label="Field Name" htmlFor="tb-field-name">
            <TextInput id="tb-field-name" value={current.label} maxLength={30} onChange={(label) => update(current.id, { label })} />
          </Field>
          <Field label="Field Type" htmlFor="tb-field-type">
            <SelectInput id="tb-field-type" value={current.type} options={FIELD_TYPES} onChange={(type) => changeType(current, type)} />
          </Field>
          <div style={{ display: "flex", gap: 10 }}>
            <div style={{ flex: 1 }}>
              <Field label="Row" htmlFor="tb-field-rows">
                <NumberInput id="tb-field-rows" min={1} max={12} disabled={current.type === "date"} value={current.rows} onChange={(rows) => update(current.id, { rows })} />
              </Field>
            </div>
            <div style={{ flex: 1 }}>
              <Field label="Column" htmlFor="tb-field-cols">
                <NumberInput id="tb-field-cols" min={1} max={12} disabled={current.type === "date"} value={current.cols} onChange={(cols) => update(current.id, { cols })} />
              </Field>
            </div>
          </div>
        </Block>
      )}
    </>
  );
};

export default ExamInfoSettings;