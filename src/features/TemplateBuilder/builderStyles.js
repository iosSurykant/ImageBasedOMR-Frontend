// A4 paper ratio (210mm x 297mm)
export const A4 = "210 / 297";

// The page is drawn at this width (px) and scaled by the zoom value
export const PAGE_BASE_WIDTH = 620;
export const PAGE_BASE_HEIGHT = (PAGE_BASE_WIDTH * 297) / 210;

// Colours used by the 2D canvas export (PNG / PDF). The UI itself uses the Tailwind tokens in index.css.
export const C = {
  primary: "#2563eb",
  border: "#e2e8f0",
  muted: "#64748b",
  navy: "#1b2a6b",
};