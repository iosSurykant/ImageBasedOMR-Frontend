import { BUBBLE_MM } from "./builderConfig";
import { PAGE_BASE_WIDTH } from "./builderStyles";

const CELL = 11;
const BUBBLE = (BUBBLE_MM * PAGE_BASE_WIDTH) / 210;

export const getBubbleDiameter = (sheetScale = 1) =>
  Math.min(BUBBLE, (CELL - 1.5) * sheetScale);

export const MIN_ROW_GAP = 2.2;

export const getRowStep = (bubble, k, per, innerH) => {
  const rowH = bubble + 4 * k;
  if (per <= 1) return rowH;
  return Math.max(bubble + MIN_ROW_GAP * k, rowH + (innerH - per * rowH) / (per - 1));
};

export const getLabelFont = (bubble) => bubble * 0.55;

export const BUBBLE_GAP = 3;
export const getBubbleGap = (k = 1) => BUBBLE_GAP * k;

export const getNumberWidth = (k = 1, digits = 2, font = getLabelFont(getBubbleDiameter(k))) =>
  Math.max(20 * k, 10.5 * k * 2.5, (Math.max(2, digits) + 1) * font * 0.62 + 2 * k);

export const getExamColPitch = (k = 1) => Math.max(CELL + 1, (getBubbleDiameter(k) + getBubbleGap(k)) / k);

export const snapTo = (v, ppu) => Math.round(v * ppu) / ppu;

export const getQuestionLayout = (k, ppu, per, innerH, options, digits = 2) => {
  const bubble = snapTo(getBubbleDiameter(k), ppu);
  const rowH = bubble + 4 * k;
  const numW = getNumberWidth(k, digits);
  const gap = snapTo(getBubbleGap(k), ppu);
  const rowsW = numW + options * (bubble + gap);
  const step = Math.floor(getRowStep(bubble, k, per, innerH) * ppu) / ppu;
  const offsetY = Math.max(0, (innerH - ((per - 1) * step + rowH)) / 2);
  return { bubble, rowH, numW, gap, rowsW, step, offsetY };
};