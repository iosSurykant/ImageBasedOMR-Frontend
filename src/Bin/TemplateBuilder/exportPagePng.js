import {
  SECTION_TYPES,
  OPTION_LETTERS,
  DEFAULT_HEADER_FIELDS,
  getPageSize,
  normalizeExamFields,
  getOmrTotal,
  getSignatures,
} from "./builderConfig";
import { C, PAGE_BASE_WIDTH } from "./builderStyles";
import {
  getBubbleDiameter,
  getLabelFont,
  getExamColPitch,
  snapTo,
  getQuestionLayout,
} from "./bubbleSizing";


const DPI = 300;
const FAMILY = '"Inter","Outfit",Arial,sans-serif';
const INK = "#111827";
const GREY = "#475569";
const BUBBLE_LINE = "#374151";

// keep in sync with WEIGHTS in components/BuilderCanvas.js
const WEIGHTS = { header: 1.2, examInfo: 2.6, omr: 5.4, footer: 1.1 };

const font = (size, weight = 400) => `${weight} ${size}px ${FAMILY}`;

const txt = (
  ctx,
  s,
  x,
  y,
  { size = 10, weight = 400, color = INK, align = "left", maxWidth } = {},
) => {
  ctx.font = font(size, weight);
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  if (maxWidth) ctx.fillText(s, x, y, maxWidth);
  else ctx.fillText(s, x, y);
};

const rect = (ctx, x, y, w, h, { stroke, lw = 1, fill } = {}) => {
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.strokeRect(x + lw / 2, y + lw / 2, w - lw, h - lw);
  }
};

const circle = (ctx, cx, cy, r, { stroke, lw = 1, fill = "#fff" } = {}) => {
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
};

const roundedSquare = (
  ctx,
  x,
  y,
  s,
  { stroke, lw = 1, fill = "#fff", r = 2 },
) => {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, s, s, r);
  else ctx.rect(x, y, s, s);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lw;
  ctx.stroke();
};

const loadImage = (src) =>
  new Promise((resolve) => {
    if (!src) return resolve(null);
    const im = new Image();
    im.onload = () => resolve(im);
    im.onerror = () => resolve(null);
    im.src = src;
  });

const drawContain = (ctx, im, x, y, w, h) => {
  const r = Math.min(w / im.width, h / im.height);
  const dw = im.width * r;
  const dh = im.height * r;
  ctx.drawImage(im, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
};

/* ------------------------------ Header ------------------------------ */

const BARCODE_H = 30;

const drawBarcode = (ctx, x, y, w, image) => {
  if (image) {
    drawContain(ctx, image, x, y, w, BARCODE_H);
  } else {
    // navy bars: 1.6 on / 1.6 off / 2.3 on / 1.5 off, repeated
    const pattern = [
      [1.6, true],
      [1.6, false],
      [2.3, true],
      [1.5, false],
    ];
    let cx = x;
    let i = 0;
    ctx.fillStyle = C.navy;
    while (cx < x + w) {
      const [len, on] = pattern[i % 4];
      if (on) ctx.fillRect(cx, y, Math.min(len, x + w - cx), BARCODE_H);
      cx += len;
      i += 1;
    }
  }
  txt(ctx, "2845ADE", x + w / 2, y + BARCODE_H + 6, {
    size: 7,
    color: C.navy,
    align: "center",
  });
};

const drawHeader = (ctx, b, config, imgs) => {
  const cy = b.y + b.h / 2;
  const bw = config.barcodeImage ? 72 : 66;
  const bx = b.x + b.w - 18 - bw;
  drawBarcode(ctx, bx, cy - (BARCODE_H + 10) / 2, bw, imgs.barcode);

  if (config.style === "style2") {
    const fields = (config.fields || DEFAULT_HEADER_FIELDS).filter(
      (f) => f.enabled,
    );
    const rowH = 11.5;
    const gap = 8;
    const total = fields.length * rowH + Math.max(0, fields.length - 1) * gap;
    const left = b.x + 18;
    const lineX = left + 92 + 12;
    const lineW = Math.min(190, bx - 20 - lineX);
    fields.forEach((f, i) => {
      const top = cy - total / 2 + i * (rowH + gap);
      txt(ctx, f.label || "Field", left, top + rowH - 5, {
        size: 11.5,
        color: GREY,
      });
      ctx.fillStyle = C.primary;
      ctx.fillRect(lineX, top + rowH, lineW, 1.2);
    });
    return;
  }

  // style 1: logo, centred titles
  const r = 28;
  const lcx = b.x + 18 + r;
  circle(ctx, lcx, cy, r, { stroke: C.border, lw: 1, fill: "#fff" });
  if (imgs.logo) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(lcx, cy, r - 0.5, 0, Math.PI * 2);
    ctx.clip();
    drawContain(ctx, imgs.logo, lcx - r, cy - r, r * 2, r * 2);
    ctx.restore();
  } else {
    txt(ctx, "LOGO", lcx, cy, {
      size: 10,
      weight: 700,
      color: C.primary,
      align: "center",
    });
  }

  const left = b.x + 18 + r * 2 + 14;
  const right = bx - 14;
  const cx = (left + right) / 2;
  const top = cy - 28;
  const maxW = right - left;
  txt(ctx, config.title || "Institute Name / Title", cx, top + 11.4, {
    size: 19,
    weight: 700,
    color: C.navy,
    align: "center",
    maxWidth: maxW,
  });
  txt(ctx, config.subtitle || "Exam name", cx, top + 33.6, {
    size: 13,
    color: GREY,
    align: "center",
    maxWidth: maxW,
  });
  txt(ctx, config.examTitle || "Session Year", cx, top + 49.7, {
    size: 10.5,
    color: C.muted,
    align: "center",
    maxWidth: maxW,
  });
};

/* ------------------------- Exam information ------------------------- */

const CELL = 11;
// column spacing of the exam-information bubbles comes from getExamColPitch (bubbleSizing.js),
// so the gap between bubbles is the same as in the questions.
const ROW_P = 12.5;

const fieldDims = (f, k) => {
  const date = f.type === "date";
  const cols = date ? 8 : f.cols;
  const rows = Math.min(date ? 10 : f.rows, 12);
  const inner = (cols - 1) * getExamColPitch(k) + CELL + (date ? 12 : 0);
  return {
    date,
    cols,
    rows,
    w: inner + 12 + 2.4,
    h: 2.4 + 4 + 16.8 + 15 + rows * ROW_P + 6,
  };
};

const drawField = (ctx, x0, y0, f, d, k) => {
  const bd = getBubbleDiameter(k) / k;
  const pitch = getExamColPitch(k);
  rect(ctx, x0, y0, d.w, d.h, { stroke: INK, lw: 1.2, fill: "#fff" });
  const left = x0 + 1.2 + 6;
  txt(ctx, f.label, left, y0 + 1.2 + 4 + 5.1, { size: 8.5, weight: 600 });
  ctx.fillStyle = "#9ca3af";
  ctx.fillRect(left, y0 + 1.2 + 4 + 12.2, d.w - 14.4, 0.6);

  const extra = (c) => (d.date ? (c > 1 ? 6 : 0) + (c > 3 ? 6 : 0) : 0);
  const boxTop = y0 + 1.2 + 4 + 16.8;
  for (let c = 0; c < d.cols; c += 1) {
    const cx = left + c * pitch + extra(c);
    rect(ctx, cx, boxTop, CELL, CELL, { stroke: INK, lw: 1 });
    for (let r = 0; r < d.rows; r += 1) {
      const cy = boxTop + CELL + 4 + r * ROW_P + 4.75;
      circle(ctx, cx + CELL / 2, cy, bd / 2, { stroke: BUBBLE_LINE, lw: 0.8 });
      txt(ctx, String(r % 10), cx + CELL / 2, cy, {
        size: Math.min(6, bd * 0.65),
        color: BUBBLE_LINE,
        align: "center",
      });
    }
  }
};

const drawExamInfo = (ctx, b, config, k) => {
  const fields = normalizeExamFields(config.fields);
  const cols = config.columns || 3;
  const cellW = (b.w - 36 - 12 * (cols - 1)) / cols;
  ctx.save();
  ctx.beginPath();
  ctx.rect(b.x, b.y, b.w, b.h);
  ctx.clip();
  let top = b.y + 6;
  for (let i = 0; i < fields.length; i += cols) {
    const row = fields.slice(i, i + cols).map((f) => ({ f, d: fieldDims(f, k) }));
    row.forEach(({ f, d }, c) => {
      const cellX = b.x + 18 + c * (cellW + 12);
      drawField(ctx, cellX + (cellW - d.w) / 2, top, f, d, k);
    });
    top += Math.max(...row.map((r) => r.d.h)) + 12;
  }
  ctx.restore();
};

/* --------------------------- OMR questions --------------------------- */

// r is in sheet px (already multiplied by k); k = sheet size relative to A4
// ppu = canvas pixels per sheet px (used to put every bubble on a whole pixel)
const drawOmr = (ctx, r, config, k, ppu) => {
  const total = Math.min(getOmrTotal(config), 300);
  const columns = Math.max(1, Math.min(config.columns || 6, total));
  const per = Math.max(1, Math.ceil(total / columns));
  const letters = OPTION_LETTERS.slice(0, config.options || 4);
  const start = config.startQuestion || 1;
  const square = config.bubbleShape === "square";

  const numFont = 10.5 * k;

  txt(
    ctx,
    config.title || "Question",
    r.x + 18 * k,
    r.y + 2 * k + (10.5 * k * 1.2) / 2,
    { size: 10.5 * k, weight: 600 },
  );

  const boxX = r.x + 18 * k;
  const boxY = r.y + 2 * k + 10.5 * k * 1.2 + 4 * k;
  const boxW = r.w - 36 * k;
  const boxH = r.y + r.h - 8 * k - boxY;
  rect(ctx, boxX, boxY, boxW, boxH, { stroke: INK, lw: 1.2, fill: "#fff" });

  const innerX = boxX + 1.2 + 6 * k;
  const innerY = boxY + 1.2 + 6 * k;
  const innerW = boxW - 2.4 - 12 * k;
  const innerH = boxH - 2.4 - 12 * k;
  const cw = (innerW - 8 * k * (columns - 1)) / columns;
  // sizes and spacing shared with the scanner JSON, all on whole pixels
  const { bubble, rowH, numW, gap, rowsW, step, offsetY } = getQuestionLayout(k, ppu, per, innerH, letters.length);
  const bubbleFont = getLabelFont(bubble);

  ctx.save();
  ctx.beginPath();
  ctx.rect(boxX + 1.2, boxY + 1.2, boxW - 2.4, boxH - 2.4);
  ctx.clip();
  for (let c = 0; c < columns; c += 1) {
    const colX = innerX + c * (cw + 8 * k);
    for (let row = 0; row < per; row += 1) {
      const q = c * per + row;
      if (q >= total) break;
      const top = snapTo(innerY + offsetY + rowH / 2 - bubble / 2, ppu) + row * step;
      const cy = top + bubble / 2;
      let x = colX + (cw - rowsW) / 2;
      txt(ctx, `${String(start + q).padStart(2, "0")}.`, x, cy, {
        size: numFont,
        weight: 400,
      });
      const x0 = snapTo(x + numW + gap, ppu);
      letters.forEach((l, i) => {
        const bx = x0 + i * (bubble + gap);
        if (square)
          roundedSquare(ctx, bx, top, bubble, {
            stroke: BUBBLE_LINE,
            lw: 0.8,
          });
        else
          circle(ctx, bx + bubble / 2, cy, bubble / 2, {
            stroke: BUBBLE_LINE,
            lw: 0.8,
          });
        txt(ctx, l, bx + bubble / 2, cy, {
          size: bubbleFont,
          color: BUBBLE_LINE,
          align: "center",
        });
      });
    }
  }
  ctx.restore();
};

/* ------------------------------ Footer ------------------------------ */

const drawFooter = (ctx, b, config) => {
  const sigs = getSignatures(config);
  const kind = config.signatureStyle || "box";
  if (!sigs.length) return;
  const avail = b.w - 40;
  const gap = 20;
  const w = Math.min(200, (avail - gap * (sigs.length - 1)) / sigs.length);
  const free = avail - w * sigs.length;
  const step = sigs.length > 1 ? w + free / (sigs.length - 1) : 0;
  const bottom = b.y + b.h - 6;

  sigs.forEach((label, i) => {
    const x = b.x + 20 + i * step;
    if (kind === "box") {
      const h = (b.h - 12) * 0.82;
      rect(ctx, x, bottom - h, w, h, {
        stroke: "#6b1d1d",
        lw: 1.2,
        fill: "#fff",
      });
      txt(ctx, label, x + w / 2, bottom - 4 - 6, {
        size: 10,
        align: "center",
        maxWidth: w - 6,
      });
    } else if (kind === "line") {
      const y = bottom - 8;
      ctx.fillStyle = INK;
      ctx.fillRect(x, y, w, 1.2);
      txt(ctx, label, x + w / 2, y - 9, {
        size: 10,
        align: "center",
        maxWidth: w - 6,
      });
    } else {
      const y = bottom - 8 - 15;
      ctx.fillStyle = INK;
      ctx.fillRect(x, y, w, 1.2);
      txt(ctx, label, x + w / 2, y + 11, {
        size: 10,
        align: "center",
        maxWidth: w - 6,
      });
    }
  });
};

/* ------------------------------- page ------------------------------- */

/** Draws the page and returns the canvas. createCanvas is only for tests. */
export const renderPageCanvas = async (
  page,
  pageSize,
  { dpi = DPI, createCanvas } = {},
) => {
  const size = getPageSize(pageSize);
  const k = size.w / 210;
  const W = Math.round((size.w / 25.4) * dpi);
  const H = Math.round((size.h / 25.4) * dpi);

  if (typeof document !== "undefined" && document.fonts && document.fonts.ready)
    await document.fonts.ready;

  const canvas = createCanvas
    ? createCanvas(W, H)
    : Object.assign(document.createElement("canvas"), { width: W, height: H });
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff"; // white background, also what JPEG and PDF need
  ctx.fillRect(0, 0, W, H);
  ctx.scale(W / (PAGE_BASE_WIDTH * k), W / (PAGE_BASE_WIDTH * k)); // now 1 unit = 1 sheet px

  const header = page.sections.find((s) => s.type === SECTION_TYPES.HEADER);
  const imgs = {
    logo: await loadImage(header && header.config.logo),
    barcode: await loadImage(header && header.config.barcodeImage),
  };

  const vw = PAGE_BASE_WIDTH; // virtual (A4-sized) page, scaled by k below
  const vh = (PAGE_BASE_WIDTH * size.h) / size.w;

  ctx.save();
  ctx.scale(k, k);

  // scanner corner marks
  ctx.fillStyle = "#000";
  [
    [12, 12],
    [vw - 24, 12],
    [12, vh - 24],
    [vw - 24, vh - 24],
  ].forEach(([x, y]) => ctx.fillRect(x, y, 12, 12));

  // sections stacked with the same weights as the builder canvas
  const gap = 6;
  const avail = vh - 52 - gap * (page.sections.length - 1);
  const sum = page.sections.reduce((t, s) => t + (WEIGHTS[s.type] || 1), 0);
  let y = 26;
  page.sections.forEach((s) => {
    const h = (avail * (WEIGHTS[s.type] || 1)) / sum;
    const box = { x: 28, y, w: vw - 56, h };
    if (s.type === SECTION_TYPES.OMR) {
      ctx.restore(); // the OMR grid is laid out in sheet px, not in A4-virtual px
      ctx.save();
      drawOmr(
        ctx,
        { x: box.x * k, y: box.y * k, w: box.w * k, h: box.h * k },
        s.config,
        k,
        W / (PAGE_BASE_WIDTH * k),
      );
      ctx.restore();
      ctx.save();
      ctx.scale(k, k);
    } else if (s.type === SECTION_TYPES.HEADER)
      drawHeader(ctx, box, s.config, imgs);
    else if (s.type === SECTION_TYPES.EXAM_INFO)
      drawExamInfo(ctx, box, s.config, k);
    else if (s.type === SECTION_TYPES.FOOTER) drawFooter(ctx, box, s.config);
    y += h + gap;
  });
  ctx.restore();

  return canvas;
};

/* ------------------------------ export ------------------------------ */

export const EXPORT_FORMATS = {
  png: { label: "PNG image", ext: "png" },
  jpeg: { label: "JPEG image", ext: "jpg" },
  pdf: { label: "PDF document", ext: "pdf" },
};

const JPEG_QUALITY = 0.95;

const canvasToBlob = (canvas, mime, quality) =>
  new Promise((resolve, reject) =>
    canvas.toBlob(
      (b) =>
        b
          ? resolve(b)
          : reject(new Error("The browser could not create the file")),
      mime,
      quality,
    ),
  );

/**
 * One-page PDF made without any library: the page image (JPEG) is placed at full
 * paper size, so printing at 100% / Actual size keeps the sheet accurate.
 */
const buildPdf = async (canvas, widthMm, heightMm) => {
  const jpeg = new Uint8Array(
    await (
      await canvasToBlob(canvas, "image/jpeg", JPEG_QUALITY)
    ).arrayBuffer(),
  );
  const pt = (mm) => ((mm * 72) / 25.4).toFixed(2);
  const wPt = pt(widthMm);
  const hPt = pt(heightMm);

  const enc = new TextEncoder();
  const chunks = [];
  const offsets = [];
  let length = 0;
  const push = (d) => {
    const bytes = typeof d === "string" ? enc.encode(d) : d;
    chunks.push(bytes);
    length += bytes.length;
  };
  const startObj = (n) => {
    offsets[n] = length;
    push(`${n} 0 obj\n`);
  };

  push("%PDF-1.4\n");
  startObj(1);
  push("<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
  startObj(2);
  push("<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n");
  startObj(3);
  push(
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${wPt} ${hPt}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`,
  );
  startObj(4);
  push(
    `<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`,
  );
  push(jpeg);
  push("\nendstream\nendobj\n");
  const content = `q ${wPt} 0 0 ${hPt} 0 0 cm /Im0 Do Q`;
  startObj(5);
  push(
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream\nendobj\n`,
  );

  const xrefAt = length;
  let xref = "xref\n0 6\n0000000000 65535 f \n";
  for (let n = 1; n <= 5; n += 1)
    xref += `${String(offsets[n]).padStart(10, "0")} 00000 n \n`;
  push(xref);
  push(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefAt}\n%%EOF\n`);

  return new Blob(chunks, { type: "application/pdf" });
};

const saveBlob = (blob, fileName) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

/**
 * Draws the page and saves it.
 * format: "png" | "jpeg" | "pdf"; baseName has no extension (it is added here).
 */
export const downloadPage = async (
  page,
  pageSize,
  baseName,
  format = "png",
) => {
  const f = EXPORT_FORMATS[format];
  if (!f) throw new Error(`Unknown format: ${format}`);
  const canvas = await renderPageCanvas(page, pageSize);

  let blob;
  if (format === "pdf") {
    const size = getPageSize(pageSize);
    blob = await buildPdf(canvas, size.w, size.h);
  } else {
    blob = await canvasToBlob(
      canvas,
      format === "jpeg" ? "image/jpeg" : "image/png",
      format === "jpeg" ? JPEG_QUALITY : undefined,
    );
  }
  saveBlob(blob, `${baseName}.${f.ext}`);
};

/** Kept for old callers: saves a PNG. */
export const downloadPagePng = (page, pageSize, fileName) =>
  downloadPage(page, pageSize, String(fileName).replace(/\.png$/i, ""), "png");

/** Draws the page and returns it as a PNG Blob (used when saving the template to the server). */
export const renderPageBlob = async (page, pageSize, { dpi = DPI } = {}) => {
  const canvas = await renderPageCanvas(page, pageSize, { dpi });
  return canvasToBlob(canvas, "image/png");
};