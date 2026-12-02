import { SECTION_TYPES, OPTION_LETTERS, DEFAULT_HEADER_FIELDS, getPageSize, getExamColumns, getCustomOptions, customInnerWidth, normalizeExamFields, getOmrTotal, getSignatures } from "./builderConfig";
import { PAGE_BASE_WIDTH } from "./builderStyles";
import { getBubbleDiameter, getExamColPitch, getQuestionLayout, snapTo } from "./bubbleSizing";

// keep in sync with WEIGHTS in exportPagePng.js and components/BuilderCanvas.jsx
const WEIGHTS = { header: 1.2, examInfo: 2.6, omr: 5.4, footer: 1.1 };
const CELL = 11;
// keep in sync with exportPagePng.js (column spacing comes from getExamColPitch)
const ROW_P = 12.5;

const BARCODE_H = 30; // height of the barcode in the header

/* ---------------- constants of the scanner format (from the new sample) ---------------- */
const QUESTION_TYPE = "questionfield";
const FORM_TYPE = "formfield"; // Roll Number, Paper Code, Date parts
const BUBBLE_INTENSITY = 30;

// Pixel size of the sheet image the scanner works on. Letter.json was made on a ~987 x 1279 px image
// = 116 DPI (8.5 in x 116). Every x / y / width / height in the JSON is in that pixel space.
// Change this one number if your scanner uses another image size.
export const SCANNER_DPI = 116;

const int = (n) => Math.round(n);
const round = (n, d = 2) => {
  const f = 10 ** d;
  return Math.round(n * f) / f;
};

const uuid = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0;
        return (c === "x" ? r : (r & 3) | 8).toString(16);
      });

/**
 * One field in the scanner format. bubbles: [{ x, y, width, height, row, col }] (integers).
 * merge: name of the merged group (Date / Month / Year share one, like "DOE" in Letter.json).
 *
 * The template editor and the scanner do NOT read each bubble position. They cut the field box into
 * rows x cols equal cells and put one bubble in the middle of every cell (radius = ratio of the
 * smaller cell side). So the box is exactly cols * pitchX wide and rows * pitchY high, and its first
 * cell is centred on the first printed bubble. pitchX / pitchY = distance between two bubble
 * centres across / down, in output pixels.
 */
const makeField = ({ name, type, direction, rows, cols, bubbles, pitchX, pitchY, origin, merge }) => {
  const first = bubbles.find((b) => b.row === 0 && b.col === 0) || bubbles[0];
  // origin = exact (not rounded) centre of the first bubble, when the caller has it
  const cx = origin ? origin.cx : first.x + first.width / 2;
  const cy = origin ? origin.cy : first.y + first.height / 2;
  return {
    totalRow: rows,
    totalCol: cols,
    fieldName: name,
    fieldType: type,
    ReadingDirection: direction,
    allowMultiple: true,
    multipleBubbleOutput: "*",
    blankOuputSymbol: "", // spelled like this in the scanner file, next to blankOutputSymbol below
    fieldValue: "Integer",
    radius: round(first.width / (2 * Math.min(pitchX, pitchY)), 3), // makes the drawn bubble as big as the printed one
    Custom: "",
    bubbleIntensity: BUBBLE_INTENSITY,
    best_bubble: false,
    isMerged: !!merge,
    merge: false,
    height: int(rows * pitchY),
    width: int(cols * pitchX),
    x: int(cx - pitchX / 2),
    y: int(cy - pitchY / 2),
    blankOutputSymbol: "#",
    id: uuid(),
    ...(merge ? { subName: merge } : {}),
    bubbles,
  };
};

/** Boxes of the sections in A4-virtual px, stacked exactly like the canvas. */
const sectionBoxes = (page, size) => {
  const vw = PAGE_BASE_WIDTH;
  const vh = (PAGE_BASE_WIDTH * size.h) / size.w;
  const gap = 6;
  const avail = vh - 52 - gap * (page.sections.length - 1);
  const sum = page.sections.reduce((t, s) => t + (WEIGHTS[s.type] || 1), 0);
  let y = 26;
  return {
    vw,
    vh,
    boxes: page.sections.map((s) => {
      const h = (avail * (WEIGHTS[s.type] || 1)) / sum;
      const box = { section: s, x: 28, y, w: vw - 56, h };
      y += h + gap;
      return box;
    }),
  };
};

/* --------------------------- Exam information --------------------------- */

const fieldDims = (f, k) => {
  if (f.type === "custom") {
    const options = getCustomOptions(f);
    return { date: false, custom: true, options, cols: 1, rows: options.length, w: customInnerWidth(options) + 12 + 2.4, h: 2.4 + 4 + 16.8 + 2 + options.length * ROW_P + 6 };
  }
  const date = f.type === "date";
  const cols = date ? 8 : f.cols;
  const rows = Math.min(date ? 10 : f.rows, 12);
  const inner = (cols - 1) * getExamColPitch(k) + CELL + (date ? 12 : 0);
  return { date, cols, rows, w: inner + 12 + 2.4, h: 2.4 + 4 + 16.8 + 15 + rows * ROW_P + 6 };
};

// s converts A4-virtual px to output units
const examFields = (box, config, k, s, skipped, merged) => {
  const fields = normalizeExamFields(config.fields);
  const cols = getExamColumns(config);
  const cellW = (box.w - 36 - 12 * (cols - 1)) / cols;
  const pitch = getExamColPitch(k);
  const out = [];
  let top = box.y + 6;

  for (let i = 0; i < fields.length; i += cols) {
    const row = fields.slice(i, i + cols).map((f) => ({ f, d: fieldDims(f, k) }));
    row.forEach(({ f, d }, c) => {
      const cellX = box.x + 18 + c * (cellW + 12);
      const x0 = cellX + (cellW - d.w) / 2;

      // the sheet clips what does not fit in the section, so a clipped grid cannot be scanned
      if (top + d.h > box.y + box.h + 0.5) {
        skipped.push(f.label);
        return;
      }

      const left = x0 + 1.2 + 6;
      const boxTop = top + 1.2 + 4 + 16.8;
      const extra = (n) => (d.date ? (n > 1 ? 6 : 0) + (n > 3 ? 6 : 0) : 0);
      const R = getBubbleDiameter(k) / (2 * k); // radius in A4-virtual px
      const CY = 4.75; // centre of the 11 px cell
      const size = int(2 * R * s);
      const centreX = (n) => (left + n * pitch + extra(n) + CELL / 2) * s;
      const rowsTop = d.custom ? boxTop + 2 : boxTop + CELL + 4;
      const centreY = (r) => (rowsTop + r * ROW_P + CY) * s;
      const bubbles = [];
      for (let r = 0; r < d.rows; r += 1) {
        for (let n = 0; n < d.cols; n += 1) {
          const cx = left + n * pitch + extra(n) + CELL / 2;
          const cy = rowsTop + r * ROW_P + CY;
          bubbles.push({ x: int((cx - R) * s), y: int((cy - R) * s), width: size, height: size, row: r, col: n });
        }
      }

      if (d.date) {
        // DD / MM / YYYY become three fields joined by one mergedFields entry, like "DOE" in Letter.json
        const parts = [["Date", 0, 2], ["Month", 2, 4], ["Year", 4, 8]];
        const kids = parts.map(([name, from, to]) =>
          makeField({
            name,
            type: FORM_TYPE,
            direction: "Column",
            rows: d.rows,
            cols: to - from,
            bubbles: bubbles.filter((b) => b.col >= from && b.col < to).map((b) => ({ ...b, col: b.col - from })),
            pitchX: pitch * s,
            pitchY: ROW_P * s,
            origin: { cx: centreX(from), cy: centreY(0) },
            merge: f.label,
          })
        );
        out.push(...kids);
        merged.push({ mergeId: uuid(), mergedName: f.label, childrenIds: kids.map((kid) => kid.id) });
      } else {
        out.push(makeField({ name: f.label, type: FORM_TYPE, direction: "Column", rows: d.rows, cols: d.cols, bubbles, pitchX: pitch * s, pitchY: ROW_P * s, origin: { cx: centreX(0), cy: centreY(0) } }));
      }
    });
    top += Math.max(...row.map((r) => r.d.h)) + 12;
  }
  return out;
};

/* ----------------------------- OMR questions ----------------------------- */

// r is in sheet px (box * k); k = sheet size relative to A4; s converts sheet px to output units
const omrFields = (r, config, k, s) => {
  const total = Math.min(getOmrTotal(config), 300);
  const columns = Math.max(1, Math.min(config.columns || 6, total));
  const per = Math.max(1, Math.ceil(total / columns));
  const letters = OPTION_LETTERS.slice(0, config.options || 4);
  const start = config.startQuestion || 1;

  const boxX = r.x + 18 * k;
  const boxY = r.y + 2 * k + 10.5 * k * 1.2 + 4 * k;
  const boxW = r.w - 36 * k;
  const boxH = r.y + r.h - 8 * k - boxY;
  const innerX = boxX + 1.2 + 6 * k;
  const innerY = boxY + 1.2 + 6 * k;
  const innerW = boxW - 2.4 - 12 * k;
  const innerH = boxH - 2.4 - 12 * k;
  const cw = (innerW - 8 * k * (columns - 1)) / columns;
  // sizes and spacing shared with the PNG, all on whole pixels
  const { bubble, rowH, numW, gap, rowsW, step, offsetY } = getQuestionLayout(k, s, per, innerH, letters.length);
  const size = int(bubble * s);

  // one field per column (Q1-Q20, Q21-Q40 ...), like Letter.json
  const out = [];
  for (let c = 0; c < columns; c += 1) {
    const colX = innerX + c * (cw + 8 * k);
    const bubbles = [];
    let first = null;
    let last = null;
    for (let row = 0; row < per; row += 1) {
      const q = c * per + row;
      if (q >= total) break;
      if (first === null) first = start + q;
      last = start + q;
      const top = snapTo(innerY + offsetY + rowH / 2 - bubble / 2, s) + row * step;
      const x0 = snapTo(colX + (cw - rowsW) / 2 + numW + gap, s);
      letters.forEach((_, i) => {
        const left = x0 + i * (bubble + gap);
        bubbles.push({ x: int(left * s), y: int(top * s), width: size, height: size, row, col: i });
      });
    }
    if (!bubbles.length) continue;
    out.push(
      makeField({
        name: first === last ? `Q${first}` : `Q${first}-Q${last}`,
        type: QUESTION_TYPE,
        direction: "Row",
        rows: last - first + 1,
        cols: letters.length,
        bubbles,
        pitchX: (bubble + gap) * s,
        pitchY: step * s,
      })
    );
  }
  return out;
};

const rectOf = (x, y, w, h, s) => ({ x: round(x * s), y: round(y * s), width: round(w * s), height: round(h * s) });

const headerRegion = (box, config, s) => {
  const cy = box.y + box.h / 2;
  const bw = config.barcodeImage ? 72 : 66;
  const bx = box.x + box.w - 18 - bw;
  const style = config.style === "style2" ? "style2" : "style1";

  const out = {
    ...rectOf(box.x, box.y, box.w, box.h, s),
    style,
    barcode: rectOf(bx, cy - BARCODE_H / 2, bw, BARCODE_H, s),
  };

  if (style === "style2") {
    const list = (config.fields || DEFAULT_HEADER_FIELDS).filter((f) => f.enabled);
    const rowH = 11.5;
    const gap = 8;
    const total = list.length * rowH + Math.max(0, list.length - 1) * gap;
    const lineX = box.x + 18 + 92 + 12;
    const lineW = Math.min(190, bx - 20 - lineX);
    out.fields = list.map((f, i) => ({
      label: f.label || "Field",
      line: rectOf(lineX, cy - total / 2 + i * (rowH + gap) + rowH, lineW, 1.2, s), // the line the student writes on
    }));
  } else {
    out.logo = rectOf(box.x + 18, cy - 28, 56, 56, s);
    out.title = config.title || "";
    out.subtitle = config.subtitle || "";
    out.examTitle = config.examTitle || "";
  }
  return out;
};

const footerRegion = (box, config, s) => {
  const sigs = getSignatures(config);
  const kind = config.signatureStyle || "box";
  const out = { ...rectOf(box.x, box.y, box.w, box.h, s), signatureStyle: kind, signatures: [] };
  if (!sigs.length) return out;

  const avail = box.w - 40;
  const gap = 20;
  const w = Math.min(200, (avail - gap * (sigs.length - 1)) / sigs.length);
  const free = avail - w * sigs.length;
  const step = sigs.length > 1 ? w + free / (sigs.length - 1) : 0;
  const bottom = box.y + box.h - 6;

  sigs.forEach((label, i) => {
    const x = box.x + 20 + i * step;
    let r;
    if (kind === "box") {
      const h = (box.h - 12) * 0.82;
      r = rectOf(x, bottom - h, w, h, s); // the signature box
    } else if (kind === "line") {
      r = rectOf(x, bottom - 8, w, 1.2, s); // the signature line
    } else {
      r = rectOf(x, bottom - 8 - 15, w, 1.2, s); // the line above the label
    }
    out.signatures.push({ label, ...r });
  });
  return out;
};

/* ------------------------------- public ------------------------------- */

export const buildTemplateJson = (page, pageSize, name, { scale = 1, includeRegions = true } = {}) => {
  const size = getPageSize(pageSize);
  const k = size.w / 210;
  const { vw, vh, boxes } = sectionBoxes(page, size);
  const skipped = [];
  const merged = [];
  const fields = [];
  let header = null;
  let footer = null;

  boxes.forEach((b) => {
    const { section } = b;
    if (section.type === SECTION_TYPES.EXAM_INFO) {
      fields.push(...examFields(b, section.config, k, k * scale, skipped, merged));
    } else if (section.type === SECTION_TYPES.OMR) {
      fields.push(...omrFields({ x: b.x * k, y: b.y * k, w: b.w * k, h: b.h * k }, section.config, k, scale));
    } else if (section.type === SECTION_TYPES.HEADER) {
      header = headerRegion(b, section.config, k * scale);
    } else if (section.type === SECTION_TYPES.FOOTER) {
      footer = footerRegion(b, section.config, k * scale);
    }
  });

  // skew marks: same x / y / width / height as the sample (no "selected" flag any more)
  const MP = 1.5; // the scanner window is a little larger than the printed mark
  const mark = (x, y) => ({ x: int((x - MP) * k * scale), y: int((y - MP) * k * scale), width: int((12 + 2 * MP) * k * scale), height: int((12 + 2 * MP) * k * scale) });
  const marks = {
    topLeft: mark(12, 12),
    bottomLeft: mark(12, vh - 24),
    topRight: mark(vw - 24, 12),
    bottomRight: mark(vw - 24, vh - 24),
  };

  const json = {
    name,
    fields,
    mergedFields: merged,
    referncefield: [marks], // "referncefield" is spelled like this in the sample
    referenceCoordinate: Object.entries(marks).map(([position, m]) => ({ position, width: m.width, height: m.height, x: m.x, y: m.y })),
    ...(includeRegions && header ? { header } : {}),
    ...(includeRegions && footer ? { footer } : {}),
  };
  return { json, skipped };
};

/** Scale that turns A4-virtual px into pixels of the scanner image (SCANNER_DPI) for this sheet size. */
export const scannerScale = (pageSize) => {
  const dims = getPageSize(pageSize);
  const widthPx = Math.round((dims.w / 25.4) * SCANNER_DPI);
  return widthPx / (PAGE_BASE_WIDTH * (dims.w / 210));
};