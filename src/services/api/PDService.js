import axiosApi from "../../Interceptor/axios";
import buildImageUrl from "../../components/common/buildImageUrl";
import { getLayoutDataById } from "./templateService";
const DEFAULT_BASE_URL = import.meta.env.VITE_BACKEND_URL;

const METHODS = { create: "post", update: "put", view: "get", remove: "delete" };
const getUrls = async () => {
  const env = import.meta.env;
  const baseUrl = (env.VITE_BACKEND_URL || DEFAULT_BASE_URL).replace(/\/+$/, "");
  return {
    VIEW: env.VITE_PD_VIEW || `${baseUrl}/api/CustomImg_Temp/ViewImgTempale`,
    CREATE: env.VITE_PD_CREATE || `${baseUrl}/api/CustomImg_Temp/CreateImgTemplate`,
    UPDATE: env.VITE_PD_UPDATE || `${baseUrl}/api/CustomImg_Temp/UpdateImgTemplate`,
    DELETE: env.VITE_PD_DELETE || `${baseUrl}/api/CustomImg_Temp/DeleteImgTempale`,
    GET_ALL_TEMPLATE: env.VITE_PD_GET_ALL || `${baseUrl}/Template/CreateTest_Template?CreatePreDesign_Temp=true`,
  };
};
export const QUESTION_LIMITS = { min: 1, max: 500 };
export const BASIC_FIELD_OPTIONS = [
  "Name", "Roll No.", "Gender", "Subject", "Class", "Section", "Date of Birth", "Booklet Series",
];
export const getErrorMessage = (err, fallback = "Something went wrong") => {
  if (err?.response?.status === 404) {
    return "The requested record or endpoint was not found (404). Please check your connection.";
  }
  if (err?.response?.status === 500) {
    return "Internal server error. Please try again later.";
  }
  if (err?.code === "ERR_NETWORK") {
    return "Unable to connect to the server. Please check if your backend is running.";
  }
  return (
    err?.response?.data?.message ||
    err?.response?.data?.error ||
    (typeof err === "string" ? err : err?.message) ||
    fallback
  );
};
const quote = (s) => `'${String(s).replace(/['"{}]/g, "").trim()}'`;
export const buildDescription = (fields = [], questions = "") =>
  `[{${fields.map(quote).join(",")}},{${quote(questions)}}]`;
export const parseDescription = (raw) => {
  if (typeof raw !== "string") return { fields: [], questions: 0 };
  const groups = [...raw.matchAll(/\{([^}]*)\}/g)].map((m) =>
    [...m[1].matchAll(/'([^']*)'|"([^"]*)"/g)].map((x) => x[1] ?? x[2]).filter(Boolean)
  );
  return { fields: groups[0] || [], questions: Number(groups[1]?.[0]) || 0 };
};
const imageBase = async () => (import.meta.env.VITE_BACKEND_URL || DEFAULT_BASE_URL).replace(/\/+$/, "");
// The API may send the image as a base64 string (with any field name)
const looksBase64 = (v) =>
  typeof v === "string" && v.length > 200 && /^[A-Za-z0-9+/=\s]+$/.test(v);
const mimeOf = (b64) => {
  if (b64.startsWith("/9j/")) return "image/jpeg";
  if (b64.startsWith("iVBOR")) return "image/png";
  if (b64.startsWith("R0lGOD")) return "image/gif";
  if (b64.startsWith("UklGR")) return "image/webp";
  return "image/png";
};
const pickImage = (r = {}) =>
  Object.values(r).find(looksBase64) ||
  r.templateImgBase64 || r.templateImg || r.imgPath || r.imgUrl || r.image;
// base64 -> data URL, image path -> full URL (shared helper: components/common/buildImageUrl)
const toImageSrc = (v, base) => {
  if (!v || typeof v !== "string") return null;
  if (/^(https?:|data:|blob:)/i.test(v)) return v;
  if (looksBase64(v)) {
    const clean = v.replace(/\s+/g, "");
    return `data:${mimeOf(clean)};base64,${clean}`;
  }
  return buildImageUrl(v, base.replace(/\/api$/i, "")) || null;
};
export const normalizeTemplate = (r = {}, base = "") => {
  const raw = r.discription ?? r.description ?? "";
  return {
    id: r.id,
    templateId: r.templateId,
    name: r.templateName ?? "",
    discription: raw,
    ...parseDescription(raw),
    imgUrl: toImageSrc(pickImage(r), base),
  };
};
const requireId = (id) => {
  if (!id) throw new Error("Template ID is required");
};
const assertOk = (res) => {
  if (res?.data?.success === false || res?.status >= 400) {
    throw new Error(res?.data?.message || "Operation failed");
  }
  return res?.data;
};
const toRows = (body) => {
  if (Array.isArray(body)) return body;
  if (Array.isArray(body?.body)) return body.body;
  if (Array.isArray(body?.data)) return body.data;
  return [];
};
const fetchImageBlob = async (imgUrl) => {
  if (!imgUrl) return null;
  if (imgUrl instanceof Blob || imgUrl instanceof File) return imgUrl;
  if (typeof imgUrl === "string" && (imgUrl.startsWith("http") || imgUrl.startsWith("blob") || imgUrl.startsWith("data"))) {
    try {
      const response = await fetch(imgUrl);
      return await response.blob();
    } catch (e) {
      console.error("Failed to fetch image blob:", e);
      return null;
    }
  }
  return null;
};
const call = async (action, options = {}) => {
  try {
    const urls = await getUrls();
    const urlMap = {
      create: urls.CREATE,
      update: urls.UPDATE,
      view: urls.VIEW,
      remove: urls.DELETE,
    };
    const url = urlMap[action];
    const method = METHODS[action];
    if (!url) throw new Error(`URL not configured for action: ${action}`);
    return await axiosApi({ method, url, ...options });
  } catch (err) {
    throw new Error(getErrorMessage(err), { cause: err });
  }
};
export const getTemplateOptions = async () => {
  try {
    const urls = await getUrls();
    const base = await imageBase();
    const res = await axiosApi.get(urls.GET_ALL_TEMPLATE);
    const rows = toRows(res.data);
    return rows.map((r) => ({
      id: String(r.id),
      label: r.fileName || r.templateName || `Template ${r.id}`,
      imgUrl: toImageSrc(pickImage(r), base),
    }));
  } catch (err) {
    throw new Error(getErrorMessage(err), { cause: err });
  }
};
export const fetchAllPreDesignTemplates = async () => {
  const base = await imageBase();
  const body = assertOk(await call("view"));
  const rows = toRows(body);
  return rows
    .map((r) => normalizeTemplate(r, base))
    .filter((t) => t.id !== undefined)
    .sort((a, b) => Number(b.id) - Number(a.id));
};
// Total number of templates on the server, if the API sends it (count / totalCount / total ...).
const readTotal = (body) => {
  for (const k of ["count", "totalCount", "totalRecords", "total"]) {
    const n = Number(body?.[k]);
    if (body?.[k] !== undefined && body?.[k] !== null && Number.isFinite(n)) return n;
  }
  return null;
};
// One page of pre-designed templates. API: GET ViewImgTempale?pageNo=<page>&record=<page size>
// (tempId is left out: 0 = all templates). Returns { rows, total } - total is null if the API does not send it.
export const fetchPreDesignPage = async ({ pageNo = 1, record = 8 } = {}) => {
  const base = await imageBase();
  const body = assertOk(await call("view", { params: { pageNo, record } }));
  return {
    rows: toRows(body)
      .map((r) => normalizeTemplate(r, base))
      .filter((t) => t.id !== undefined),
    total: readTotal(body),
  };
};
export const queryTemplates = (all, { search = "", type = "", page = 1, range = 6 } = {}) => {
  const q = search.trim().toLowerCase();
  const filtered = all.filter(
    (t) =>
      (!type || String(t.templateId) === String(type)) &&
      (!q || String(t.id).includes(q) || t.name.toLowerCase().includes(q))
  );
  const start = (page - 1) * range;
  return { record: filtered.slice(start, start + range), count: filtered.length };
};
export const createPreDesignTemplate = async ({ templateId, name, fields, questions, imgUrl }) => {
  const fd = new FormData();
  fd.append("TemplateId", templateId);
  fd.append("TemplateName", name);
  fd.append("discription", buildDescription(fields, questions));
  const blob = await fetchImageBlob(imgUrl);
  if (blob) fd.append("TemplateImg", blob, "template.png");
  return assertOk(await call("create", { data: fd }));
};
export const updatePreDesignTemplate = async (id, { templateId, name, fields, questions, imgUrl }) => {
  requireId(id);
  const fd = new FormData();
  fd.append("Id", id);
  if (templateId !== undefined && templateId !== "") fd.append("TemplateId", templateId);
  if (name !== undefined) fd.append("TemplateName", name);
  if (fields !== undefined && questions !== undefined) {
    fd.append("discription", buildDescription(fields, questions));
  }
  const blob = await fetchImageBlob(imgUrl);
  if (blob) fd.append("TemplateImg", blob, "template.png");
  return assertOk(await call("update", { data: fd }));
};
export const deletePreDesignTemplate = async (id) => {
  requireId(id);
  return assertOk(await call("remove", { params: { templateIdVal: id } }));
};

// ---------------------------------------------------------------------------
// Blocks on a base template's sheet (Roll Number, Paper Code, Barcode ...)
// Source: the layout JSON saved by Template Manager. Positions are in image pixels.
// Question grids are never listed: they always stay on the sheet.
// ---------------------------------------------------------------------------
export const blocksFromLayout = (layout) => {
  const fields = Array.isArray(layout?.fields) ? layout.fields : [];
  const merged = layout?.mergedfields ?? layout?.mergedFields ?? [];
  const isQuestion = (f) => f?.fieldType === "questionfield";
  const rect = (f) => ({
    x: Number(f.x) || 0,
    y: Number(f.y) || 0,
    width: Number(f.width) || 0,
    height: Number(f.height) || 0,
  });

  const byId = new Map(fields.filter((f) => f?.id !== undefined).map((f) => [f.id, f]));
  const grouped = new Set();
  const blocks = [];

  // boxes merged into one field count as one block (named after the merge)
  (Array.isArray(merged) ? merged : []).forEach((m) => {
    const kids = (m?.childrenIds || []).map((id) => byId.get(id)).filter(Boolean);
    kids.forEach((k) => grouped.add(k));
    if (m?.mergedName && kids.length && !kids.every(isQuestion)) {
      blocks.push({ name: String(m.mergedName).trim(), type: kids[0].fieldType, rects: kids.map(rect) });
    }
  });

  fields.forEach((f) => {
    if (!f?.fieldName || isQuestion(f) || grouped.has(f)) return;
    blocks.push({ name: String(f.fieldName).trim(), type: f.fieldType, rects: [rect(f)] });
  });

  // same name twice = one block with several boxes
  const byName = new Map();
  blocks.forEach((b) => {
    const key = b.name.toLowerCase();
    const found = byName.get(key);
    if (found) found.rects.push(...b.rects);
    else byName.set(key, { ...b, rects: [...b.rects] });
  });
  return [...byName.values()].filter((b) => b.rects.some((r) => r.width > 0 && r.height > 0));
};

// Returns [] when the template has no saved layout or the request fails (callers fall back to defaults).
export const getTemplateBlocks = async (templateId) => {
  if (templateId === undefined || templateId === null || templateId === "") return [];
  try {
    const res = await getLayoutDataById(templateId);
    const jsonPath = res?.data?.data?.jsonPath;
    if (!jsonPath) return [];
    const encodedPath = jsonPath.split("/").map(encodeURIComponent).join("/");
    const { data } = await axiosApi.get(`${import.meta.env.VITE_BACKEND_URL}${encodedPath}`);
    return blocksFromLayout(data);
  } catch (err) {
    console.error("Could not read template layout:", err);
    return [];
  }
};