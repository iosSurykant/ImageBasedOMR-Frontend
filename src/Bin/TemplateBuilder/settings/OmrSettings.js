import React from "react";
import { Block, Field, TextInput, NumberInput, TickLine } from "./FormControls";
import { getOmrTotal, getMaxQuestions } from "../builderConfig";
import { C } from "../builderStyles";

const MAX_COLUMNS = 8;
const groupsOf = (perColumn) => Math.max(1, Math.ceil(perColumn / 6)); // "Row" = blocks of 6 rows

const OmrSettings = ({ config, onChange, pageSize = "A4" }) => {
  const max = getMaxQuestions(pageSize);
  const total = Math.min(getOmrTotal(config), max);
  const columns = Math.max(1, Math.min(config.columns || 6, MAX_COLUMNS));
  const rows = groupsOf(Math.ceil(total / columns)); // always matches what the page shows

  const setTotal = (questions) =>
    onChange({
      questions,
      endQuestion: (config.startQuestion || 1) + questions - 1,
      rows: groupsOf(Math.ceil(questions / columns)),
    });
  const setColumns = (c) => onChange({ columns: c, rows: groupsOf(Math.ceil(total / c)) });
  // more rows per column means fewer columns are needed
  const setRows = (r) => {
    const c = Math.max(1, Math.min(MAX_COLUMNS, Math.ceil(total / (r * 6))));
    onChange({ columns: c, rows: r });
  };

  return (
    <>
      <Block>
        <div style={{ fontSize: 16, fontWeight: 600, color: C.text, marginBottom: 12 }}>Section Fields</div>
        <Field label="Title" htmlFor="tb-omr-title">
          <TextInput id="tb-omr-title" value={config.title || ""} maxLength={40} placeholder="e.g. Question" onChange={(title) => onChange({ title })} />
        </Field>
        <Field label="No. Of Question" htmlFor="tb-omr-total">
          <NumberInput id="tb-omr-total" max={max} value={total} onChange={setTotal} />
          <div style={{ fontSize: 11, color: C.muted, marginTop: 4 }}>{pageSize} sheet holds up to {max} questions.</div>
        </Field>
        <div style={{ display: "flex", gap: 10 }}>
          <div style={{ flex: 1 }}>
            <Field label="Row" htmlFor="tb-omr-rows">
              <NumberInput id="tb-omr-rows" min={1} max={20} value={rows} onChange={setRows} />
            </Field>
          </div>
          <div style={{ flex: 1 }}>
            <Field label="Column" htmlFor="tb-omr-cols">
              <NumberInput id="tb-omr-cols" min={1} max={MAX_COLUMNS} value={columns} onChange={setColumns} />
            </Field>
          </div>
        </div>
        <div style={{ fontSize: 11, color: C.muted, marginTop: -4 }}>
          Questions are spread evenly over the columns, and the bubbles resize to fit the sheet.
        </div>
      </Block>
      <Block>
        <TickLine>Safe printable area</TickLine>
        <TickLine>Barcode safe zone</TickLine>
        <TickLine>Skew point protection</TickLine>
      </Block>
    </>
  );
};

export default OmrSettings;