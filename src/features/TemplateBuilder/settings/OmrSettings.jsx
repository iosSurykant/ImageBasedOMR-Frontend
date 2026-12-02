import React from "react";
import { OPTION_LETTERS, getMaxQuestions, getOmrTotal } from "../builderConfig";
import { Block, OptionCards, NumberField, TextField } from "./FormControls";

const SHAPES = [
  { value: "round", label: "Round" },
  { value: "square", label: "Square" },
];

const OmrSettings = ({ config, pageSize, onChange }) => {
  const max = getMaxQuestions(pageSize);
  const start = config.startQuestion || 1;
  const total = getOmrTotal(config);

  // questions and endQuestion always move together
  const setQuestions = (n) => onChange({ questions: n, endQuestion: start + n - 1 });
  const setStart = (n) => onChange({ startQuestion: n, endQuestion: n + total - 1 });

  return (
    <>
      <Block title="Question Section">
        <TextField label="Section title" value={config.title} placeholder="Question" onChange={(v) => onChange({ title: v })} />
        <NumberField label={`Number of questions (max ${max})`} value={total} min={1} max={max} onChange={setQuestions} />
        <NumberField label="First question number" value={start} min={1} max={9999} onChange={setStart} />
      </Block>

      <Block title="Layout">
        <NumberField label="Columns" value={config.columns || 6} min={1} max={10} onChange={(v) => onChange({ columns: v })} />
        <NumberField label={`Options per question (A-${OPTION_LETTERS[(config.options || 4) - 1]})`} value={config.options || 4} min={2} max={OPTION_LETTERS.length} onChange={(v) => onChange({ options: v })} />
      </Block>

      <Block title="Bubble Shape">
        <OptionCards label="Bubble shape" value={config.bubbleShape || "round"} options={SHAPES} onChange={(v) => onChange({ bubbleShape: v })} />
      </Block>
    </>
  );
};

export default OmrSettings;