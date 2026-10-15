import React, { useEffect, useRef, useState } from "react";
import { FiCheck, FiChevronDown, FiImage, FiPlus } from "react-icons/fi";
import { toast } from "react-toastify";
import { C, S } from "../builderStyles";

/** A group of controls with a bold title and a divider underneath (the panel is a stack of these). */
export const Block = ({ title, action, children }) => (
  <div style={{ padding: "12px 14px", borderBottom: `1px solid ${C.panelLine}` }}>
    {(title || action) && (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10, minHeight: 26 }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: C.text }}>{title}</div>
        {action}
      </div>
    )}
    {children}
  </div>
);

/** Label + control wrapper used by every settings panel. */
export const Field = ({ label, htmlFor, children }) => (
  <div style={{ marginBottom: 12 }}>
    <label htmlFor={htmlFor} style={S.label}>{label}</label>
    {children}
  </div>
);

export const TextInput = ({ id, value, onChange, placeholder, maxLength, disabled }) => (
  <input
    id={id}
    type="text"
    value={value}
    maxLength={maxLength}
    placeholder={placeholder}
    disabled={disabled}
    onChange={(e) => onChange(e.target.value)}
    style={S.input}
  />
);

/**
 * Number box. While the user types, the box keeps what they typed (it can be empty) and only a valid
 * number is sent to onChange, clamped to min..max. On blur it shows the real value again.
 * Nothing is sent when the number did not change, so the template is not marked as edited.
 */
export const NumberInput = ({ id, value, onChange, min = 1, max = 500, disabled }) => {
  const [text, setText] = useState(String(value));
  const typing = useRef(false);

  // follow changes that come from outside (another field, a reset) while the user is not typing
  useEffect(() => {
    if (!typing.current) setText(String(value));
  }, [value]);

  const handleChange = (e) => {
    const raw = e.target.value;
    setText(raw);
    const n = Number(raw);
    if (raw === "" || !Number.isFinite(n)) return;
    const next = Math.max(min, Math.min(max, n));
    if (next !== value) onChange(next);
  };

  return (
    <input
      id={id}
      type="number"
      min={min}
      max={max}
      value={text}
      disabled={disabled}
      onFocus={() => {
        typing.current = true;
      }}
      onChange={handleChange}
      onBlur={() => {
        typing.current = false;
        setText(String(value));
      }}
      style={{ ...S.input, opacity: disabled ? 0.6 : 1 }}
    />
  );
};

export const SelectInput = ({ id, value, options, onChange, disabled }) => (
  <div style={{ position: "relative" }}>
    <select
      id={id}
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
      style={{ ...S.input, appearance: "none", WebkitAppearance: "none", paddingRight: 34 }}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
    <FiChevronDown size={15} style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", color: C.muted, pointerEvents: "none" }} />
  </div>
);

/** Thin grey bars used to draw the little previews inside option cards. */
export const Bar = ({ w = "100%", h = 3, color = "#cbd5e1" }) => (
  <span style={{ display: "block", width: w, height: h, backgroundColor: color, borderRadius: 1 }} />
);

/**
 * Small card with a mini picture and a caption (Header Preset, Section Setting, Signature Style).
 * radio=true adds the dot before the caption, like "Style 01".
 */
export const OptionCard = ({ selected, onClick, label, radio = false, height = 54, children }) => (
  <button
    type="button"
    role="radio"
    aria-checked={selected}
    onClick={onClick}
    style={{ flex: 1, minWidth: 0, background: "none", border: "none", padding: 0, cursor: "pointer", textAlign: "center" }}
  >
    <div
      style={{
        height,
        padding: 7,
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        gap: 3,
        overflow: "hidden",
        borderRadius: 6,
        border: `1px solid ${selected ? C.primary : C.border}`,
        backgroundColor: selected ? "#eaf1ff" : "#fff",
      }}
    >
      {children}
    </div>
    <div style={{ marginTop: 5, fontSize: 11, fontWeight: selected ? 600 : 400, color: selected ? C.primary : C.muted, display: "flex", alignItems: "center", justifyContent: "center", gap: 5 }}>
      {radio && (
        <span
          aria-hidden="true"
          style={{ width: 8, height: 8, borderRadius: "50%", boxSizing: "border-box", border: selected ? "none" : `1.5px solid ${C.faint}`, backgroundColor: selected ? C.primary : "transparent" }}
        />
      )}
      {label}
    </div>
  </button>
);

/** Image picker: preview square + blue "Upload ..." button + hint. Value is a data URL. */
export const UploadRow = ({ label, value, onChange }) => {
  const input = useRef(null);

  const pick = (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    if (!/^image\/(png|svg\+xml)$/.test(file.type)) {
      toast.warning("Please choose a PNG or SVG file");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.warning("The file is larger than 2MB");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => onChange(reader.result);
    reader.readAsDataURL(file);
  };

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <span style={{ width: 40, height: 40, borderRadius: 6, backgroundColor: "#e8f0fe", color: C.primary, display: "inline-flex", alignItems: "center", justifyContent: "center", overflow: "hidden", flexShrink: 0 }}>
        {value ? <img src={value} alt="" style={{ width: "100%", height: "100%", objectFit: "contain" }} /> : <FiImage size={20} />}
      </span>
      <div style={{ minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <button
            type="button"
            onClick={() => input.current.click()}
            style={{ border: "none", borderRadius: 4, backgroundColor: "#1d78d6", color: "#fff", fontSize: 11, fontWeight: 600, padding: "5px 12px", cursor: "pointer" }}
          >
            {label}
          </button>
          {value && (
            <button type="button" onClick={() => onChange(null)} style={{ background: "none", border: "none", padding: 0, fontSize: 11, color: C.danger, cursor: "pointer" }}>
              Remove
            </button>
          )}
        </div>
        <div style={{ fontSize: 10, color: C.faint, marginTop: 4 }}>PNG, SVG &middot; Max 2MB</div>
      </div>
      <input ref={input} type="file" accept="image/png,image/svg+xml" onChange={pick} style={{ display: "none" }} />
    </div>
  );
};

/** Checkbox with the label on the right. */
export const CheckRow = ({ label, checked, onChange }) => (
  <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#475569", cursor: "pointer", padding: "5px 0", margin: 0 }}>
    <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} style={{ width: 16, height: 16, accentColor: C.primary, margin: 0 }} />
    {label}
  </label>
);

/** Outlined blue "+ Add" button. */
export const AddButton = ({ onClick, label = "Add" }) => (
  <button
    type="button"
    onClick={onClick}
    style={{ display: "inline-flex", alignItems: "center", gap: 5, height: 28, padding: "0 12px", fontSize: 13, fontWeight: 500, color: C.primary, backgroundColor: "#fff", border: `1px solid ${C.primary}`, borderRadius: 4, cursor: "pointer" }}
  >
    <FiPlus size={14} /> {label}
  </button>
);

/** Green tick line ("Safe printable area"). */
export const TickLine = ({ children }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11, color: C.ok, lineHeight: 1.7 }}>
    <FiCheck size={11} /> {children}
  </div>
);