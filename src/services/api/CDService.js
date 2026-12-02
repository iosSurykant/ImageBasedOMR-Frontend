import axiosApi from "../../Interceptor/axios";
import { toast } from "react-hot-toast";
import buildImageUrl from "../../components/common/buildImageUrl";
import { createBlankLayout, getOmrTotal, SECTION_TYPES, withAllConfigured } from "../../features/TemplateBuilder/builderConfig";
import { buildTemplateJson, scannerScale, SCANNER_DPI } from "../../features/TemplateBuilder/exportTemplateJson";
import { renderPageBlob } from "../../features/TemplateBuilder/exportPagePng";

/**
 * Custom-Design (Template Builder) API.
 * Replaces features/TemplateBuilder/templateApi.js: no getUrls() helper any more,
 * the backend address comes from .env (VITE_BACKEND_URL) and the paths are listed right here.
 */

// Same backend rule as components/common/buildImageUrl.jsx, so the API and the saved files
// (images, json) always point to the same server:  .env -> VITE_BACKEND_URL=http://192.168.1.51:9900
const API_BASE = (import.meta.env.VITE_BACKEND_URL || window.location.origin)
  .replace(/\/+$/, "")
  .replace(/\/api$/i, "");

// Real routes (same as TB_GET / TB_SAVE / TB_UPDATE / TB_DELETE in your ApiConfig)
const EP = {
  get: `${API_BASE}/api/CustomImg_Temp/getimgtempDes`, // GET ?FindTempId=0&pageNo=1&record=20 -> list, ?FindTempId=<id> -> one template
  save: `${API_BASE}/api/CustomImg_Temp/createimgtempDes`, // POST (FormData)
  update: `${API_BASE}/api/CustomImg_Temp/UpdateImgtempDes`, // PUT (FormData)
  remove: `${API_BASE}/api/CustomImg_Temp/DeleteimgtempDes`, // DELETE ?TempId=<id>
};

/* ----------------------- reading whatever the server returns ----------------------- */

// reads a key whatever its letter case is ("templateJSON", "TemplateJSON" ...)
const pick = (obj, ...names) => {
  if (!obj || typeof obj !== "object") return undefined;
  const keys = Object.keys(obj);
  for (const n of names) {
    const key = keys.find((k) => k.toLowerCase() === n.toLowerCase());
    if (key !== undefined && obj[key] !== null && obj[key] !== undefined) return obj[key];
  }
  return undefined;
};

// the API may answer with the record, a list, or { data / record / result: record }
const unwrap = (data) => {
  let d = data;
  for (let i = 0; i < 3; i += 1) {
    if (Array.isArray(d)) d = d[0];
    else if (d && typeof d === "object" && pick(d, "templateName", "templateJSON") === undefined) d = pick(d, "data", "record", "result", "template") ?? d;
    else break;
  }
  return d;
};

/* ------------------------------- file helpers ------------------------------- */

// "TempManager\\ABC.json" / "ImageManager\\ABC.png" / "wFileManager\\1049\\..." -> full backend URL
const fileUrl = (path) => buildImageUrl(path);

const fetchText = async (path) => {
  const res = await fetch(fileUrl(path));
  if (!res.ok) throw new Error("Could not read the template file from the server.");
  return res.text();
};

// images come back as data URLs so the canvas export is not blocked by cross-origin images
const toDataUrl = async (path) => {
  try {
    const res = await fetch(fileUrl(path));
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise((resolve) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = () => resolve(null);
      r.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
};

const dataUrlToBlob = async (dataUrl) => (await fetch(dataUrl)).blob();

const headerOf = (page) => page.sections.find((s) => s.type === SECTION_TYPES.HEADER)?.config || {};

// the layout that goes into the JSON file: no images (they are separate files) and no server info
const layoutForFile = (layout) => {
  const { server: _server, ...rest } = layout;
  return {
    ...rest,
    pages: layout.pages.map((p) => ({
      ...p,
      sections: p.sections.map((s) => (s.type === SECTION_TYPES.HEADER ? { ...s, config: { ...s.config, logo: null, barcodeImage: null } } : s)),
    })),
  };
};

export const buildScannerJson = (layout) => {
  const size = layout.pageSize || "A4";
  const name = `${(layout.name || "omr-sheet").trim()}${layout.id ? `##${layout.id}` : ""}`;
  return buildTemplateJson(layout.pages[0], size, name, { scale: scannerScale(size) });
};

/* --------------------------------- list --------------------------------- */

const SHOW_THUMBS = false;

// "08-10-2026 10:27:57" (dd-MM-yyyy HH:mm:ss) -> ISO string
const parseCreated = (s) => {
  const m = /^(\d{2})-(\d{2})-(\d{4})(?:\s+(\d{2}):(\d{2}):(\d{2}))?$/.exec(String(s || "").trim());
  if (!m) {
    const d = new Date(s);
    return Number.isNaN(d.getTime()) ? "" : d.toISOString();
  }
  const [, dd, mm, yyyy, h = "0", mi = "0", se = "0"] = m;
  return new Date(+yyyy, +mm - 1, +dd, +h, +mi, +se).toISOString();
};

// Total number of templates, if the API sends one (count / totalCount / totalRecords / total)
const readTotal = (body) => {
  for (const k of ["count", "totalCount", "totalRecords", "total"]) {
    const n = Number(body?.[k]);
    if (body?.[k] !== undefined && body?.[k] !== null && Number.isFinite(n)) return n;
  }
  return null;
};

const SEARCH_LIMIT = 1000; // while searching, fetch this many and filter here (the API has no search)

const toRow = (r) => ({
  id: pick(r, "templateId"),
  name: pick(r, "templateName") || "Untitled Template",
  createdBy: "Admin", // the list has no creator field
  description: pick(r, "discription", "description") || "",
  updatedAt: parseCreated(pick(r, "create")),
  imgPath: pick(r, "imgPath") || "",
});

const withThumb = ({ imgPath, ...row }) => ({
  ...row,
  thumbnail: SHOW_THUMBS && imgPath ? fileUrl(imgPath) : null,
});

/**
 * GET api/CustomImg_Temp/getimgtempDes?FindTempId=0&pageNo=<page>&record=<page size>
 *   FindTempId 0 = every template, pageNo / record = server side paging.
 * Returns { record, count }. count is null when the API sends no total.
 */
export const getCustomDesignList = async ({ search = "", page = 1, range = 10 } = {}) => {
  const q = search.trim().toLowerCase();

  // Searching: pull a big page once, filter and page it here
  if (q) {
    const res = await axiosApi.get(EP.get, { params: { FindTempId: 0, pageNo: 1, record: SEARCH_LIMIT } });
    const list = Array.isArray(res.data) ? res.data : pick(res.data, "data", "record", "result");
    if (!Array.isArray(list)) throw new Error("The template list did not come back as a list.");
    const rows = list.map(toRow).filter((r) => r.name.toLowerCase().includes(q));
    return { record: rows.slice((page - 1) * range, page * range).map(withThumb), count: rows.length };
  }

  const res = await axiosApi.get(EP.get, { params: { FindTempId: 0, pageNo: page, record: range } });
  const list = Array.isArray(res.data) ? res.data : pick(res.data, "data", "record", "result");
  if (!Array.isArray(list)) throw new Error("The template list did not come back as a list.");

  // Server ignored pageNo / record and sent everything: page it here so Sr. No. stays right
  if (list.length > range) {
    const rows = list.map(toRow);
    return { record: rows.slice((page - 1) * range, page * range).map(withThumb), count: rows.length };
  }
  return { record: list.map(toRow).map(withThumb), count: readTotal(res.data) };
};

/* -------------------------------- delete -------------------------------- */

export const deleteCustomDesign = async (templateId) => {
  const res = await axiosApi.delete(EP.remove, { params: { TempId: templateId } });
  return res.data;
};

/* --------------------------------- read --------------------------------- */

export const getTemplateLayout = async (templateId) => {
  if (templateId === undefined || templateId === null || templateId === "") return createBlankLayout();

  const res = await axiosApi.get(EP.get, { params: { FindTempId: templateId } });
  const rec = Array.isArray(res.data)
    ? res.data.find((r) => String(pick(r, "templateId")) === String(templateId)) ?? res.data[0]
    : unwrap(res.data);
  if (!rec || typeof rec !== "object") throw new Error("Template not found.");

  // the JSON is a saved file: read it and take the builder layout out of it
  const jsonPath = pick(rec, "jsonPath", "templateJSON");
  if (!jsonPath) throw new Error("This template has no saved JSON file.");
  const isText = typeof jsonPath === "string" && jsonPath.trim().startsWith("{");
  const parsed = isText ? JSON.parse(jsonPath) : JSON.parse(await fetchText(jsonPath));

  const saved = parsed && parsed.builderLayout;
  if (!saved || !Array.isArray(saved.pages) || !saved.pages.length) {
    throw new Error("This template was not made with the Template Builder, so it cannot be opened here.");
  }

  const logoPath = pick(rec, "templateDesignBar", "templateLogo") || "";
  const barcodePath = pick(rec, "templateDesignImg", "templateBarcode") || "";
  const [logo, barcode] = await Promise.all([logoPath ? toDataUrl(logoPath) : null, barcodePath ? toDataUrl(barcodePath) : null]);

  return {
    ...saved,
    id: pick(rec, "templateId") ?? templateId,
    name: pick(rec, "templateName") ?? saved.name,
    pages: saved.pages.map((p) => ({
      ...p,
      sections: p.sections.map((s) => (s.type === SECTION_TYPES.HEADER ? { ...s, config: { ...s.config, logo: logo || null, barcodeImage: barcode || null } } : s)),
    })),
    // what the server already holds, sent back unchanged on the next save
    server: {
      templateId: "", // this endpoint only returns the numeric id; a text TemplateId is generated on save
      description: pick(rec, "discriotion", "discription") ?? "",
      json: isText ? "" : jsonPath,
      img: pick(rec, "imgPath") ?? "",
      logo: logoPath,
      barcode: barcodePath,
    },
  };
};

/* --------------------------------- save --------------------------------- */

/** Creates (no id yet) or updates the template. Returns { id, server }. */
export const saveTemplateLayout = async (layout) => {
  const size = layout.pageSize || "A4";
  const page = layout.pages[0];
  const header = headerOf(page);
  const server = layout.server || {};
  const safe = (layout.name || "omr-sheet").trim().replace(/[^\w-]+/g, "_");

  const { json, skipped } = buildScannerJson(layout);
  if (skipped.length) toast.warning(`Left out of the scanner JSON (cut off on the sheet): ${skipped.join(", ")}`);
  const body = { ...json, builderLayout: layoutForFile(layout) };

  const jsonName = `${safe}.json`;
  const imgName = `${safe}.png`;
  const logoBlob = header.logo ? await dataUrlToBlob(header.logo) : null;
  const barcodeBlob = header.barcodeImage ? await dataUrlToBlob(header.barcodeImage) : null;
  const extOf = (blob) => (blob.type.includes("svg") ? "svg" : "png");
  const logoName = logoBlob ? `logo.${extOf(logoBlob)}` : "";
  const barcodeName = barcodeBlob ? `barcode.${extOf(barcodeBlob)}` : "";

  // text fields: the server's own value when it already has one, otherwise the file name / a readable value
  const omr = page.sections.find((s) => s.type === SECTION_TYPES.OMR);
  const questions = omr ? getOmrTotal(omr.config) : 0;
  const templateId = server.templateId || `TPL-${Date.now().toString(36).toUpperCase()}`;
  const description = server.description || `${size} sheet, ${questions} questions (Template Builder)`;

  const fd = new FormData();
  fd.append("Id", String(layout.id ?? 0));
  fd.append("TemplateName", layout.name.trim());
  fd.append("TemplateId", templateId);
  fd.append("Discription", description); // spelled like this on the server
  fd.append("TemplateJSON", server.json || jsonName);
  fd.append("TemplateImg", server.img || imgName);
  fd.append("TemplateLogo", logoBlob ? server.logo || logoName : "");
  fd.append("TemplateBarcode", barcodeBlob ? server.barcode || barcodeName : "");

  fd.append("TemplateJsonFile", new Blob([JSON.stringify(body)], { type: "application/json" }), jsonName);
  fd.append("TemplateImgFile", await renderPageBlob(withAllConfigured(page), size, { dpi: SCANNER_DPI }), imgName);
  if (logoBlob) fd.append("TemplateLogoFile", logoBlob, logoName);
  if (barcodeBlob) fd.append("TemplateBarcodeFile", barcodeBlob, barcodeName);

  const res = layout.id ? await axiosApi.put(EP.update, fd) : await axiosApi.post(EP.save, fd);

  const data = unwrap(res.data);
  const returned = typeof data === "number" || typeof data === "string" ? data : pick(data, "id") ?? pick(res.data, "id");
  const id = returned ?? layout.id;
  // the builder goes back to the list after saving, so a reply without an id is not an error
  if (id === undefined || id === null || Number(id) === 0) console.warn("Save did not return an id:", res.data);
  return { id: id ?? null, server: { ...server, templateId, description } };
};