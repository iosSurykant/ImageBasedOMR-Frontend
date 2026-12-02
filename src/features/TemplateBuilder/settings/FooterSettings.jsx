import React from "react";
import { DEFAULT_SIGNATURES, SIGNATURE_STYLES, getSignatures } from "../builderConfig";
import { Block, OptionCards, NumberField, TextField } from "./FormControls";

const FooterSettings = ({ config, onChange }) => {
  const signatures = getSignatures(config);
  const count = signatures.length;

  const setCount = (n) =>
    onChange({
      signatureCount: n,
      signatures: Array.from({ length: n }, (_, i) => signatures[i] ?? DEFAULT_SIGNATURES[i] ?? `Signature ${i + 1}`),
    });
  const setLabel = (i, value) => onChange({ signatures: signatures.map((s, n) => (n === i ? value : s)) });

  return (
    <>
      <Block title="Signature Style">
        <OptionCards label="Signature style" value={config.signatureStyle || "box"} options={SIGNATURE_STYLES} onChange={(v) => onChange({ signatureStyle: v })} />
      </Block>

      <Block title="Signatures">
        <NumberField label="How many (0 - 4)" value={count} min={0} max={4} onChange={setCount} />
        {signatures.map((label, i) => (
          <TextField key={i} label={`Signature ${i + 1}`} value={label} onChange={(v) => setLabel(i, v)} />
        ))}
      </Block>
    </>
  );
};

export default FooterSettings;