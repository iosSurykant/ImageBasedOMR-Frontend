import axiosApi from "@/Interceptor/axios";
import { getUrls } from "@/helper/url_helper";
import { toast } from "react-hot-toast";
import { createBlankLayout, getOmrTotal, SECTION_TYPES , withAllConfigured } from "./builderConfig";
import { buildTemplateJson, scannerScale, SCANNER_DPI } from "./exportTemplateJson";
import { renderPageBlob } from "./exportPagePng";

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

const fileUrl = async (path) => {
  if (/^https?:\/\//i.test(path)) return path;
  const { MAIN_URL } = await getUrls();
  let p = String(path).replace(/\\+/g, "/"); // "TempManager\\a.json" -> "TempManager/a.json"
  // the server sometimes returns a full disk path (D:/.../wFileManager/1049/...): keep only the web part
  if (/^[a-zA-Z]:\//.test(p)) {
    const i = p.toLowerCase().indexOf("/wfilemanager/");
    if (i >= 0) p = p.slice(i + 1);
  }
  return `${String(MAIN_URL).replace(/\/+$/, "")}/${encodeURI(p.replace(/^\/+/, ""))}`;
};

const fetchText = async (path) => {
  const res = await fetch(await fileUrl(path));
  if (!res.ok) throw new Error("Could not read the template file from the server.");
  return res.text();
};

// images come back as data URLs so the canvas export is not blocked by cross-origin images
const toDataUrl = async (path) => {
  try {
    const res = await fetch(await fileUrl(path));
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise((resolve) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = () => resolve(null);
      r.readAsDataURL(blob);
    });
  } catch (e) {
    return null;
  }
};

const dataUrlToBlob = async (dataUrl) => (await fetch(dataUrl)).blob();

const headerOf = (page) => page.sections.find((s) => s.type === SECTION_TYPES.HEADER)?.config || {};

// the layout that goes into the JSON file: no images (they are separate files) and no server info
const layoutForFile = (layout) => {
  const { server, ...rest } = layout;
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

export const getCustomDesignList = async ({ search = "", page = 1, range = 6 } = {}) => {
  const urls = await getUrls();
  if (!urls.TB_GET) throw new Error("TB_GET is missing in InitializeURL.js");
  const res = await axiosApi.get(urls.TB_GET, { params: { TempId: 0 } });
  console.log("getimgtempDes:", urls.TB_GET, res.status, res.data); // temporary, remove when it works
  const list = Array.isArray(res.data) ? res.data : pick(res.data, "data", "record", "result");
  if (!Array.isArray(list)) throw new Error("The template list did not come back as a list. Check the Console.");

  const q = search.trim().toLowerCase();
  const rows = list
    .map((r) => ({
      id: pick(r, "templateId"),
      name: pick(r, "templateName") || "Untitled Template",
      createdBy: "Admin", // the list has no creator field
      updatedAt: parseCreated(pick(r, "create")),
      imgPath: pick(r, "imgPath") || "",
    }))
    .filter((r) => !q || r.name.toLowerCase().includes(q))
    .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));

  const record = await Promise.all(
    rows.slice((page - 1) * range, page * range).map(async ({ imgPath, ...row }) => ({
      ...row,
      thumbnail: SHOW_THUMBS && imgPath ? await fileUrl(imgPath.replace(/\\+/g, "/")) : null,
    }))
  );

  return { record, count: rows.length };
};
export const deleteCustomDesign = async (templateId) => {
  const urls = await getUrls();
  if (!urls.TB_DELETE) throw new Error("TB_DELETE is missing in InitializeURL.js");

  // a relative path would be sent to the React dev server, so add the backend address
  const path = String(urls.TB_DELETE);
  const url = /^https?:\/\//i.test(path)
    ? path
    : `${String(urls.MAIN_URL).replace(/\/+$/, "")}/${path.replace(/^\/+/, "")}`;

  const res = await axiosApi.delete(url, { params: { TempId: templateId } });
  return res.data;
};
export const getTemplateLayout = async (templateId) => {
  if (templateId === undefined || templateId === null || templateId === "") return createBlankLayout();

  const urls = await getUrls();
  if (!urls.TB_GET) throw new Error("TB_GET is missing in InitializeURL.js");
  const res = await axiosApi.get(urls.TB_GET, { params: { TempId: templateId } });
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


/** Creates (no id yet) or updates the template. Returns { id }. */
export const saveTemplateLayout = async (layout) => {
  const size = layout.pageSize || "A4";
  const page = layout.pages[0];
  const header = headerOf(page);
  const server = layout.server || {};
  const safe = (layout.name || "omr-sheet").trim().replace(/[^\w-]+/g, "_");

  const { json, skipped } = buildScannerJson(layout);
  if (skipped.length) toast(`Left out of the scanner JSON (cut off on the sheet): ${skipped.join(", ")}`, { icon: "⚠️" }); // react-hot-toast has no toast.warning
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
  fd.append("Discription", description);
  fd.append("TemplateJSON", server.json || jsonName);
  fd.append("TemplateImg", server.img || imgName);
  fd.append("TemplateLogo", logoBlob ? server.logo || logoName : "");
  fd.append("TemplateBarcode", barcodeBlob ? server.barcode || barcodeName : "");

  fd.append("TemplateJsonFile", new Blob([JSON.stringify(body)], { type: "application/json" }), jsonName);
  fd.append("TemplateImgFile", await renderPageBlob(withAllConfigured(page), size, { dpi: SCANNER_DPI }), imgName);
  if (logoBlob) fd.append("TemplateLogoFile", logoBlob, logoName);
  if (barcodeBlob) fd.append("TemplateBarcodeFile", barcodeBlob, barcodeName);

  const urls = await getUrls();
  let res;
  if (layout.id) {
    // Update existing template
    res = await axiosApi.put(urls.TB_UPDATE, fd);
  } else {
    // Create new template
    res = await axiosApi.post(urls.TB_SAVE, fd);
  }

  const data = unwrap(res.data);
  const returned = typeof data === "number" || typeof data === "string" ? data : pick(data, "id") ?? pick(res.data, "id");
  const id = returned ?? layout.id;
  // the builder goes back to the list after saving, so a reply without an id is not an error
  if (id === undefined || id === null || Number(id) === 0) console.warn("createimgtempDes did not return an id:", res.data);
  return { id: id ?? null, server: { ...server, templateId, description } };
};