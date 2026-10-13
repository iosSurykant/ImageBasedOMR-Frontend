export const FONT = '"Inter", "Outfit", -apple-system, "Segoe UI", sans-serif';

// A4 paper (210mm x 297mm)
export const A4 = "210 / 297";

// The page is drawn at this width (px) and scaled by the zoom value
export const PAGE_BASE_WIDTH = 620;
export const PAGE_BASE_HEIGHT = (PAGE_BASE_WIDTH * 297) / 210;

export const C = {
  primary: "#2563eb",
  gradient: "linear-gradient(to left, #3969FE, #1047D5)",
  border: "#e2e8f0",
  text: "#1e293b",
  muted: "#64748b",
  faint: "#94a3b8",
  surface: "#f8fafc",
  danger: "#dc3545",
  panelLine: "#e8ecf3",
  canvasBg: "#e9effd",
  dot: "#c5cfe8",
  sectionBorder: "#0f9f6e",
  sectionBg: "rgba(16, 185, 129, 0.13)",
  sectionTag: "#0f9f6e",
  navy: "#1b2a6b",
  purpleBg: "#ede9fe",
  purple: "#6d28d9",
  ok: "#1c9a6c",
  okBg: "#e7f6ee",
};

export const S = {
  panel: {
    backgroundColor: "#fff",
    border: "1px solid #eff2f5",
    borderRadius: 12,
    padding: 16,
    boxShadow: "0 0 20px rgba(76, 87, 125, 0.03)",
  },
  btnPrimary: {
    background: C.gradient,
    border: "none",
    color: "#fff",
    fontWeight: 500,
    fontSize: 14,
    borderRadius: 6,
    padding: "9px 18px",
    cursor: "pointer",
    whiteSpace: "nowrap",
  },
  btnGhost: {
    backgroundColor: "#fff",
    border: `1px solid ${C.border}`,
    color: C.text,
    fontWeight: 500,
    fontSize: 13,
    borderRadius: 6,
    padding: "7px 14px",
    cursor: "pointer",
  },
  label: { fontSize: 13, fontWeight: 500, color: C.text, marginBottom: 6, display: "block" },
  input: {
    width: "100%",
    height: 42,
    borderRadius: 6,
    border: `1px solid ${C.border}`,
    fontSize: 14,
    color: "#475569",
    padding: "0 12px",
    backgroundColor: "#fafbfd",
    outline: "none",
  },
};