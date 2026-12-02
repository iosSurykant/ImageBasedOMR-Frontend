import React from "react";
import { FiPlus, FiTrash2 } from "react-icons/fi";
import {
  CUSTOM_MAX_CHARS,
  CUSTOM_MAX_COLUMNS,
  EXAM_COLUMN_OPTIONS,
  EXAM_MAX_FIELDS,
  FIELD_TYPES,
  applyFormLimit,
  getCustomOptions,
  getExamColumns,
  newFieldId,
} from "../builderConfig";
import { Block, OptionCards, NumberField, inputCls, labelCls, dashedAddBtn } from "./FormControls";

const ExamInfoSettings = ({ config, onChange }) => {
  const fields = config.fields || [];
  const limit = Math.min(getExamColumns(config), EXAM_MAX_FIELDS); // form limit: 2 / 3 / 4

  const setField = (id, patch) => onChange({ fields: fields.map((f) => (f.id === id ? { ...f, ...patch } : f)) });
  const remove = (id) => onChange({ fields: fields.filter((f) => f.id !== id) });
  const add = () =>
    onChange({ fields: [...fields, { id: newFieldId(), label: `Field ${fields.length + 1}`, type: "bubbleGrid", rows: 10, cols: 5 }] });

  // the form limit also creates / hides fields, so the row always matches the limit
  const changeLimit = (n) => onChange(applyFormLimit(config, n));

  const changeType = (f, t) => {
    if (t === "date") setField(f.id, { type: "date", rows: 10, cols: 8 });
    else if (t === "custom") setField(f.id, { type: "custom", rows: 2, cols: 2, options: ["Male", "Female"] });
    else setField(f.id, { type: "bubbleGrid", rows: f.type === "bubbleGrid" ? f.rows : 10, cols: f.type === "bubbleGrid" ? f.cols : 5 });
  };

  // Custom: one input per column, each limited to 12 characters
  const setCustomCount = (f, n) => {
    const options = getCustomOptions({ ...f, cols: n });
    setField(f.id, { cols: n, rows: n, options });
  };
  const setOption = (f, index, value) => {
    const options = getCustomOptions(f);
    options[index] = value.slice(0, CUSTOM_MAX_CHARS);
    setField(f.id, { options });
  };

  return (
    <>
      <Block title="Section Setting">
        <OptionCards
          label="Form limit"
          columns={EXAM_COLUMN_OPTIONS.length}
          value={limit}
          options={EXAM_COLUMN_OPTIONS.map((n) => ({ value: n, label: `${n} forms` }))}
          onChange={changeLimit}
        />
      </Block>

      <Block title={`Fields (${fields.length}/${limit})`}>
        <div className="flex flex-col gap-3">
          {fields.map((f, i) => {
            const type = f.type === "gender" ? "custom" : f.type || "bubbleGrid";
            const options = type === "custom" ? getCustomOptions({ ...f, type }) : [];
            return (
              <div key={f.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                <div className="flex items-center gap-2">
                  <span className="grid size-6 shrink-0 place-items-center rounded-md bg-blue-100 text-[11px] font-bold text-blue-700">{i + 1}</span>
                  <input className={`${inputCls} !h-9 !bg-white`} aria-label="Field label" value={f.label} maxLength={30} onChange={(e) => setField(f.id, { label: e.target.value })} />
                  <button
                    type="button"
                    aria-label={`Remove ${f.label}`}
                    title={fields.length <= 1 ? "At least one field is needed" : "Remove"}
                    disabled={fields.length <= 1}
                    onClick={() => remove(f.id)}
                    className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-lg border border-rose-100 bg-rose-50/60 text-rose-500 transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-rose-50/60"
                  >
                    <FiTrash2 size={14} />
                  </button>
                </div>

                <select
                  aria-label="Data type"
                  value={type}
                  onChange={(e) => changeType(f, e.target.value)}
                  className={`${inputCls} mt-2 !h-9 !bg-white cursor-pointer`}
                >
                  {FIELD_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>

                {type === "bubbleGrid" && (
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <NumberField label="Digits (columns)" value={f.cols ?? 5} min={1} max={10} onChange={(v) => setField(f.id, { cols: v })} />
                    <NumberField label="Rows" value={f.rows ?? 10} min={2} max={12} onChange={(v) => setField(f.id, { rows: v })} />
                  </div>
                )}
                {type === "custom" && (
                  <div className="mt-2">
                    <NumberField label="Columns" value={options.length} min={1} max={CUSTOM_MAX_COLUMNS} onChange={(v) => setCustomCount(f, v)} />
                    {options.map((o, k) => (
                      <label key={k} className="mb-2 block last:mb-0">
                        <span className={labelCls}>Column {k + 1} <span className="font-normal text-slate-400">({o.length}/{CUSTOM_MAX_CHARS})</span></span>
                        <input
                          className={`${inputCls} !h-9 !bg-white`}
                          value={o}
                          maxLength={CUSTOM_MAX_CHARS}
                          onChange={(e) => setOption({ ...f, type }, k, e.target.value)}
                        />
                      </label>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <button type="button" onClick={add} disabled={fields.length >= limit} className={`${dashedAddBtn} mt-3`}>
          <FiPlus size={14} /> Add field
        </button>
      </Block>
    </>
  );
};

export default ExamInfoSettings;