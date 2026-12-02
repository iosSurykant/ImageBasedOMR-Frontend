import React, { useEffect, useState } from "react";
import { RxCross2 } from "react-icons/rx";
import { FiDownload, FiInfo } from "react-icons/fi";
import { toast } from "react-hot-toast";
import ModalShell from "./ModalShell";
import OmrPreview from "./OmrPreview";
import { getTemplateBlocks } from "../../../services/api/PDService";
import { WIDE_MODAL, closeIconBtn, ghostBtn, iconBadge, inputCls, labelCls, modalHead, previewFrame, primaryBtn } from "../pdUi";

const MAX_COPIES = 200;
// image pixels added around each hidden block so its caption / frame line is covered too
const PAD = 12;
// A4 in millimetres
const A4_W = 210;
const A4_H = 297;

const norm = (s) => String(s).trim().toLowerCase();

// Loads the sheet image. crossOrigin lets us draw it on a canvas (the image server must allow CORS).
const loadImage = (src) =>
  new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => (img.naturalWidth && img.naturalHeight ? resolve(img) : resolve(null));
    img.onerror = () => resolve(null);
    img.src = src;
  });

// Blocks the admin did NOT keep. If none of the saved fields match a block on the sheet
// (an older template saved with the fixed field list) nothing is hidden.
export const hiddenBlocks = (blocks, fields) => {
  const keep = new Set((fields || []).map(norm));
  if (!blocks.length || !blocks.some((b) => keep.has(norm(b.name)))) return [];
  return blocks.filter((b) => !keep.has(norm(b.name)));
};

export const coverRects = (hidden, size) =>
  hidden
    .flatMap((b) => b.rects)
    .filter((r) => r.width > 0 && r.height > 0)
    .map((r) => {
      const x = Math.max(0, r.x - PAD);
      const y = Math.max(0, r.y - PAD);
      return {
        x,
        y,
        width: Math.min(size.w - x, r.width + PAD * 2),
        height: Math.min(size.h - y, r.height + PAD * 2),
      };
    });

// Preview: the sheet with white boxes over the blocks that are not wanted.
const CoveredSheet = ({ src, w, h, rects, alt }) => (
  <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="xMidYMid meet" role="img" aria-label={alt} style={{ width: "100%", height: "100%", display: "block" }}>
    <image href={src} x="0" y="0" width={w} height={h} />
    {rects.map((r, i) => (
      <rect key={i} x={r.x} y={r.y} width={r.width} height={r.height} fill="#fff" />
    ))}
  </svg>
);

const safeName = (s) =>
  String(s || "omr-sheet")
    .replace(/[^\w\- ]+/g, "")
    .trim()
    .replace(/\s+/g, "_") || "omr-sheet";

// Builds a real A4 PDF. The sheet is drawn at its exact proportions, so nothing is stretched or skewed,
// and the hidden blocks are painted white on the image itself.
const buildPdf = async (item, copies, img, rects) => {
  const { jsPDF } = await import("jspdf");

  const w = img.naturalWidth;
  const h = img.naturalHeight;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  ctx.fillStyle = "#fff";
  rects.forEach((r) => ctx.fillRect(r.x, r.y, r.width, r.height));
  const data = canvas.toDataURL("image/png"); // throws if the image server blocks CORS

  // fit inside A4 keeping the ratio (an A4 sheet image fills the page exactly)
  const scale = Math.min(A4_W / w, A4_H / h);
  const pw = w * scale;
  const ph = h * scale;
  const x = (A4_W - pw) / 2;

  const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait", compress: true });
  for (let i = 0; i < copies; i += 1) {
    if (i > 0) pdf.addPage("a4", "portrait");
    // same alias on every page, so the image data is stored once in the file
    pdf.addImage(data, "PNG", x, 0, pw, ph, "sheet", "FAST");
  }
  pdf.save(`${safeName(item.name)}_OMR_${copies}.pdf`);
};

const DownloadTemplateModal = ({ item, onClose }) => {
  const [copies, setCopies] = useState("1");
  const [layout, setLayout] = useState(null); // { blocks, img } once the sheet layout has been read
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!item) return undefined;
    let alive = true;
    Promise.all([getTemplateBlocks(item.templateId), loadImage(item.imgUrl)]).then(
      ([blocks, img]) => alive && setLayout({ blocks, img })
    );
    return () => {
      alive = false;
    };
  }, [item?.templateId, item?.imgUrl]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!item) return null;

  const size = layout?.img ? { w: layout.img.naturalWidth, h: layout.img.naturalHeight } : null;
  const hidden = layout ? hiddenBlocks(layout.blocks, item.fields) : [];
  const rects = size ? coverRects(hidden, size) : [];

  const handleDownload = async (e) => {
    e.preventDefault();
    const n = Number(copies);
    if (!Number.isInteger(n) || n < 1 || n > MAX_COPIES) {
      toast(`Number of sheets must be a whole number from 1 to ${MAX_COPIES}`, { icon: "⚠️" });
      return;
    }
    if (!layout?.img) {
      toast.error("The sheet image could not be loaded");
      return;
    }
    setBusy(true);
    try {
      await buildPdf(item, n, layout.img, rects);
      toast.success("PDF downloaded");
    } catch (err) {
      console.error(err);
      toast.error("Could not create the PDF. The image may be blocked by CORS.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <ModalShell label={`Download ${item.name}`} onClose={onClose} maxWidth={WIDE_MODAL} closeOnEscape={!busy}>
      <form noValidate onSubmit={handleDownload}>
        <div className={modalHead}>
          <div className="flex min-w-0 items-center gap-3">
            <span className={iconBadge}>
              <FiDownload size={18} />
            </span>
            <div className="min-w-0">
              <div className="text-base font-semibold text-slate-900">Download OMR sheet</div>
              <div className="truncate text-xs text-slate-500">{item.name} · Template ID {item.id}</div>
            </div>
          </div>
          <button type="button" aria-label="Close" onClick={onClose} disabled={busy} className={closeIconBtn}>
            <RxCross2 size={17} />
          </button>
        </div>

        <div className="flex flex-wrap gap-5 p-5">
          <div className="mx-auto w-full max-w-[460px] flex-[1_1_320px] self-start">
            <div className={previewFrame}>
              <div className="aspect-[200/280] bg-white shadow-[0_8px_24px_rgba(15,23,42,0.15)]">
                {size && item.imgUrl ? (
                  <CoveredSheet src={item.imgUrl} w={size.w} h={size.h} rects={rects} alt="Sheet as it will be downloaded" />
                ) : (
                  <OmrPreview src={item.imgUrl} alt="Template preview" />
                )}
              </div>
            </div>
            <div className="mt-2 text-center text-[11px] text-slate-500">Preview shows the sheet as it will be in the PDF</div>
          </div>

          <div className="min-w-0 flex-[2_1_280px]">
            {hidden.length > 0 && (
              <div className="mb-4 rounded-xl bg-slate-50 px-3.5 py-2.5 text-[13px] text-slate-600 ring-1 ring-slate-100">
                Left blank in the PDF: <b className="text-slate-900">{hidden.map((b) => b.name).join(", ")}</b>
              </div>
            )}

            <div className="mb-4">
              <label htmlFor="pd-copies" className={labelCls}>
                Number of sheets
              </label>
              <input
                id="pd-copies"
                type="number"
                inputMode="numeric"
                min={1}
                max={MAX_COPIES}
                value={copies}
                onChange={(e) => setCopies(e.target.value)}
                className={`${inputCls} max-w-[160px] tabular-nums`}
              />
              <p className="m-0 mt-1.5 text-xs text-slate-500">Up to {MAX_COPIES} at a time. Each sheet is one A4 page in the PDF.</p>
            </div>

            <div className="mb-4 rounded-xl bg-amber-50 px-4 py-3 text-[13px] text-amber-900 ring-1 ring-amber-200">
              <div className="mb-1.5 flex items-center gap-2 font-semibold">
                <FiInfo size={15} /> Before you print the PDF
              </div>
              <ul className="m-0 list-disc space-y-1 pl-5">
                <li>Paper: <b>A4</b>, <b>Portrait</b>. Scale: <b>100% / Actual size</b>, not &quot;Fit to page&quot;.</li>
                <li>Margins: <b>None</b>. Headers and footers: <b>off</b>.</li>
                <li>Print on plain white paper at the best quality your printer offers.</li>
                <li>All 4 corner marks and the timing marks must be fully visible on the printout. Do not crop, fold or staple the sheet.</li>
              </ul>
            </div>

            <div className="flex justify-end gap-2.5 pt-1">
              <button type="button" onClick={onClose} disabled={busy} className={ghostBtn}>
                Close
              </button>
              <button type="submit" disabled={!layout || !layout.img || busy} className={primaryBtn}>
                <FiDownload size={15} /> {!layout ? "Preparing..." : busy ? "Creating PDF..." : "Download PDF"}
              </button>
            </div>
          </div>
        </div>
      </form>
    </ModalShell>
  );
};

export default DownloadTemplateModal;