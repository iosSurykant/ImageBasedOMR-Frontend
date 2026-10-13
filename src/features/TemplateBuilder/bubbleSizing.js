import { BUBBLE_MM } from "./builderConfig";
import { PAGE_BASE_WIDTH } from "./builderStyles";

const CELL = 11;
const BUBBLE = (BUBBLE_MM * PAGE_BASE_WIDTH) / 210;

// Diameter in sheet-scaled drawing units, shared by every bubble field.
export const getBubbleDiameter = (sheetScale = 1) =>
  Math.min(BUBBLE, (CELL - 1.5) * sheetScale);

// Rows never get closer than this (A4-sized units, scaled by sheet size) between bubble edges.
// Used by the canvas, the PNG/PDF and the JSON so all three place the rows identically.
export const MIN_ROW_GAP = 2.2;

// Distance between two question rows (centre to centre). Spreads rows over the free height,
// and squeezes them (down to MIN_ROW_GAP) when there are too many rows to fit.
export const getRowStep = (bubble, k, per, innerH) => {
  const rowH = bubble + 4 * k;
  if (per <= 1) return rowH;
  return Math.max(bubble + MIN_ROW_GAP * k, rowH + (innerH - per * rowH) / (per - 1));
};

// One font size for the question number and the A/B/C/D letters, so they look alike.
export const getLabelFont = (bubble) => bubble * 0.55;
// Gap between two neighbouring bubbles in a row (edge to edge), in sheet px.
// Same for the Exam Information columns and the question options.
export const BUBBLE_GAP = 3;
export const getBubbleGap = (k = 1) => BUBBLE_GAP * k;

// Width reserved for the question number ("01."), shared by the PNG and the JSON.
export const getNumberWidth = (k = 1) => Math.max(20 * k, 10.5 * k * 2.5);

// Centre-to-centre distance of the Exam Information columns, in A4-virtual px.
// Bubble + the same gap as the questions; never smaller than the header box (CELL) + 1.
export const getExamColPitch = (k = 1) => Math.max(CELL + 1, (getBubbleDiameter(k) + getBubbleGap(k)) / k);

// Rounds a drawing value to a whole output pixel. ppu = output pixels per drawing unit.
// The saved PNG is only ~116 DPI, so a bubble that starts on a fractional pixel is drawn blurry
// and looks bigger or smaller than its neighbours. The PNG and the JSON both snap the same way.
export const snapTo = (v, ppu) => Math.round(v * ppu) / ppu;

/**
 * Everything the question grid needs, snapped to whole output pixels, so the canvas PNG and the
 * scanner JSON place every bubble identically and every row / column has exactly the same spacing.
 * ppu = output pixels per sheet px. Returns sizes in sheet px (multiples of 1 / ppu).
 */
export const getQuestionLayout = (k, ppu, per, innerH, options) => {
  const bubble = snapTo(getBubbleDiameter(k), ppu);
  const rowH = bubble + 4 * k;
  const numW = getNumberWidth(k);
  const gap = snapTo(getBubbleGap(k), ppu);
  const rowsW = numW + options * (bubble + gap);
  // whole-pixel row step (rounded down so the last row never leaves the box)
  const step = Math.floor(getRowStep(bubble, k, per, innerH) * ppu) / ppu;
  // any space left over is shared top and bottom
  const offsetY = Math.max(0, (innerH - ((per - 1) * step + rowH)) / 2);
  return { bubble, rowH, numW, gap, rowsW, step, offsetY };
};