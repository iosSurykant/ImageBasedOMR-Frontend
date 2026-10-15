import React from "react";
import { Block, Field, TextInput, NumberInput, OptionCard } from "./FormControls";
import { SIGNATURE_STYLES, getSignatures, DEFAULT_SIGNATURES } from "../builderConfig";
import { C } from "../builderStyles";

const SigThumb = ({ kind }) => (
  <div style={{ height: "100%", position: "relative" }}>
    {kind === "box" && <span style={{ position: "absolute", inset: 0, backgroundColor: "#dbe7fb", border: "1px solid #bcd0f7" }} />}
    <span style={{ position: "absolute", left: 0, right: 0, top: kind === "box" ? "40%" : kind === "upper" ? "55%" : "30%", fontSize: 5, color: C.faint, textAlign: "center" }}>Signature</span>
    {kind === "line" && <span style={{ position: "absolute", left: 4, right: 4, top: "62%", borderTop: `1px solid ${C.faint}` }} />}
    {kind === "upper" && <span style={{ position: "absolute", left: 4, right: 4, top: "40%", borderTop: `1px solid ${C.faint}` }} />}
  </div>
);

const FooterSettings = ({ config, onChange }) => {
  const sigs = getSignatures(config);
  const style = config.signatureStyle || "box";

  const setCount = (signatureCount) =>
    onChange({
      signatureCount,
      signatures: Array.from({ length: signatureCount }, (_, i) => sigs[i] ?? DEFAULT_SIGNATURES[i] ?? `Signature ${i + 1}`),
    });
  const setSig = (i, value) => onChange({ signatures: sigs.map((s, idx) => (idx === i ? value : s)) });

  return (
    <>
      <Block title="Signature Style">
        <div role="radiogroup" aria-label="Signature style" style={{ display: "flex", gap: 10 }}>
          {SIGNATURE_STYLES.map((o) => (
            <OptionCard key={o.value} height={58} selected={style === o.value} label={o.label} onClick={() => onChange({ signatureStyle: o.value })}>
              <SigThumb kind={o.value} />
            </OptionCard>
          ))}
        </div>
      </Block>
      <Block>
        <Field label="No. Of Signature" htmlFor="tb-footer-count">
          <NumberInput id="tb-footer-count" min={0} max={4} value={sigs.length} onChange={setCount} />
        </Field>
        {sigs.map((s, i) => (
          <Field key={i} label={`Signature ${i + 1}`} htmlFor={`tb-footer-sig-${i}`}>
            <TextInput id={`tb-footer-sig-${i}`} value={s} maxLength={40} onChange={(v) => setSig(i, v)} />
          </Field>
        ))}
      </Block>
    </>
  );
};

export default FooterSettings;