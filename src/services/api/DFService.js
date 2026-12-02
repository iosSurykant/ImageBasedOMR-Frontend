import axiosApi from "../../Interceptor/axios"
import buildImageUrl from "../../components/common/buildImageUrl";

const DF_LIST = "api/DataFinalization/DataFinalGetList";
const DF_REC_UPDATE = "api/DataFinalization/DataFinalRecUpdate";
// const DF_FINAL_UPDATE = "api/DataFinalization/DataFinalRecUpdate";

const REMARK_KEYS = "UserEmailId|UserRole|TemplateId|TestName|TableName";
const DEFAULT_FIELDS = [
  { key: "Roll Number", label: "Roll Number", valueType: "digits", maxLen: 0 },
  { key: "Post Code", label: "Post Code", valueType: "digits", maxLen: 0 },
];
const QUESTION_RANGE = /^\s*Q?(\d+)\s*(?:-\s*Q?(\d+))?\s*$/i;
const DEFAULT_SIZE = { w: 1654, h: 2339 };

const pick = (obj, ...names) => {
  if (!obj || typeof obj !== "object") return undefined;
  const keys = Object.keys(obj);
  for (const n of names) {
    const key = keys.find((k) => k.toLowerCase() === n.toLowerCase());
    if (key !== undefined && obj[key] !== null && obj[key] !== undefined) return obj[key];
  }
  return undefined;
};

const toList = (data) =>
  Array.isArray(data) ? data : pick(data, "records", "record", "data", "result") || [];

// page / range are only sent when given (the API defaults to page 1, range 10)
const fetchList = (sr, extra = {}) => axiosApi.get(DF_LIST, { params: { Sr: sr, ...extra } });

// total number of tests, if the API reports it (the field name is not documented, so try the usual ones)
const readTotal = (data) => {
  const n = Number(pick(data, "totalCount", "totalRecords", "totalRecord", "totalItems", "total", "count"));
  return Number.isFinite(n) ? n : null;
};

const layoutSize = (raw) => {
  const refs = Array.isArray(raw.referenceCoordinate) ? raw.referenceCoordinate : [];
  if (!refs.length) return DEFAULT_SIZE;
  const right = Math.max(...refs.map((r) => Number(r.x) + Number(r.width)));
  const bottom = Math.max(...refs.map((r) => Number(r.y) + Number(r.height)));
  const left = Math.min(...refs.map((r) => Number(r.x)));
  const top = Math.min(...refs.map((r) => Number(r.y)));
  return { w: right + left, h: bottom + top };
};

const normalizeLayout = (raw) => {
  const questionFields = [];
  const infoFields = [];
  let next = 1;

  raw.fields.forEach((f) => {
    const direction = String(f.ReadingDirection || "Row").toLowerCase() === "column" ? "col" : "row";
    const rows = Number(f.totalRow) || 0;
    const cols = Number(f.totalCol) || 0;
    const base = {
      name: String(f.fieldName ?? "").trim(),
      x: Number(f.x),
      y: Number(f.y),
      width: Number(f.width),
      height: Number(f.height),
      rows,
      cols,
      direction,
      bubbles: Array.isArray(f.bubbles) ? f.bubbles : [],
    };

    if (/question/i.test(String(f.fieldType))) {
      const m = QUESTION_RANGE.exec(base.name);
      const count = direction === "col" ? cols : rows;
      const from = m ? Number(m[1]) : next;
      const to = m && m[2] ? Number(m[2]) : from + count - 1;
      next = to + 1;
      questionFields.push({ ...base, from, to });
    } else {
      // positions = how many characters the bubbles can spell out
      const positions = direction === "col" ? cols : rows;

      infoFields.push({
        ...base,
        key: base.name,
        valueType: /num|digit/i.test(String(f.fieldValue)) ? "digits" : "text",
        maxLen: positions > 1 ? positions : 0,
      });
    }
  });

  return { questionFields, infoFields, size: layoutSize(raw) };
};

const parseLayout = (raw) => {
  if (!raw || typeof raw !== "object") return null;
  const src = raw.layout && typeof raw.layout === "object" ? raw.layout : raw;
  return Array.isArray(src.fields) ? normalizeLayout(src) : null;
};

const isQcDone = (v) =>
  v === true || ["Y", "YES", "TRUE", "1"].includes(String(v ?? "").trim().toUpperCase());

const capitalize = (s) => {
  const t = String(s || "").trim();
  return t ? t.charAt(0).toUpperCase() + t.slice(1).toLowerCase() : "";
};

const formatDate = (value) => {
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? String(value || "")
    : d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};

const parseRemark = (remark) => {
  const text = String(remark || "");
  const re = new RegExp(`(?:^|,)(${REMARK_KEYS})-`, "g");
  const found = [];
  let m;
  while ((m = re.exec(text))) found.push({ key: m[1], start: m.index + m[0].length, from: m.index });
  const out = {};
  found.forEach((f, i) => {
    out[f.key] = text.slice(f.start, i + 1 < found.length ? found[i + 1].from : text.length).trim();
  });
  return out;
};

const mapRow = (r) => {
  const info = parseRemark(pick(r, "remark"));
  const email = info.UserEmailId || "";
  const empId = pick(r, "empId");
  return {
    id: pick(r, "sr"),
    testId: pick(r, "testId"),
    testName: info.TestName || "Untitled Test",
    username: email ? email.split("@")[0] : empId !== undefined ? `User ${empId}` : "",
    email,
    role: capitalize(info.UserRole),
    date: formatDate(pick(r, "time")),
    status: capitalize(pick(r, "state")) || "Pending",
  };
};

// One page of tests (Sr=0 means "list all tests"). Returns { rows, total } - total is null if the API does not send it.
export const getFinalizationList = async ({ page = 1, range = 10 } = {}) => {
  const res = await fetchList(0, { page, range });
  return { rows: toList(res.data).map(mapRow), total: readTotal(res.data) };
};
const layoutCache = new Map();
const loadLayout = async (path) => {
  const p = String(path || "").trim();
  if (!p || /not found/i.test(p) || !/\.json$/i.test(p)) return null;
  if (layoutCache.has(p)) return layoutCache.get(p);
  try {
    const res = await fetch(buildImageUrl(p));
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const layout = parseLayout(await res.json());
    if (layout) layoutCache.set(p, layout);
    return layout;
  } catch {
    return null;
  }
};

const findTemplatePath = async (sr, data, rows) => {
  const direct = pick(data, "templateJSON") || pick(rows[0], "templateJSON");
  if (direct) return direct;
  try {
    const row = toList((await fetchList(0)).data).find((r) => String(pick(r, "sr")) === String(sr));
    return pick(row, "templateJSON");
  } catch {
    return undefined;
  }
};

const mapAnswer = (v) => {
  const value = String(v ?? "").trim().toUpperCase();
  if (!value) return { value: "-", issue: "blank" };
  return { value, issue: value.length > 1 ? "multiple" : null };
};

const questionKeys = (s) =>
  Object.keys(s)
    .filter((k) => /^Q\d+$/i.test(k))
    .sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)));

const baseName = (path) => String(path || "").replace(/\\/g, "/").split("/").pop();

const mapFields = (s, layout) => {
  const defs = layout?.infoFields?.length
    ? layout.infoFields.map((d) => ({ key: d.key, label: d.name, valueType: d.valueType, maxLen: d.maxLen }))
    : DEFAULT_FIELDS;
  return defs.map((d) => {
    const rowKey = Object.keys(s).find((k) => k.toLowerCase() === String(d.key).toLowerCase());
    const v = rowKey === undefined ? undefined : s[rowKey];
    return {
      key: d.key,
      label: d.label,
      valueType: d.valueType,
      maxLen: d.maxLen,
      rowKey: rowKey ?? null,
      value: v === null || v === undefined ? "" : String(v),
    };
  });
};

const mapSheet = (s, i, title, parentSr, sharedLayout) => {
  const rawFile = pick(s, "fileName");
  const layout = parseLayout(pick(s, "layout", "coordinates", "regions")) || sharedLayout;
  return {
    id: pick(s, "id") ?? i + 1,
    sr: parentSr,
    rowSr: pick(s, "sr"),
    fileName: baseName(rawFile),
    imageUrl: buildImageUrl(rawFile),
    template: title,
    createdBy: pick(s, "userName") || "",
    scanTime: pick(s, "liveTime") || "",
    fields: mapFields(s, layout),
    status: isQcDone(pick(s, "qc")) ? "Complete" : "Pending",
    layout,
    answers: questionKeys(s).map((k) => mapAnswer(s[k])),
  };
};

export const getFinalizationTest = async (sr) => {
  const res = await fetchList(sr);
  const rows = toList(res.data);
  if (!rows.length) throw new Error("No scanned sheets were found for this test.");

  const tableName = String(pick(res.data, "tableName") || "");
  const title = tableName.split("_")[3] || "Scanned Sheets";

  const layout =
    parseLayout(pick(res.data, "layout", "templateLayout", "coordinates", "regions")) ||
    (await loadLayout(await findTemplatePath(sr, res.data, rows)));

  const sheets = rows.map((r, i) => mapSheet(r, i, title, sr, layout));
  const firstOpen = sheets.findIndex((s) => s.status !== "Complete");

  return { tableName, title, templateName: title, sheets, startIndex: firstOpen === -1 ? 0 : firstOpen };
};

const buildSheetPayload = (sheet, tableName) => {
  const data = { Sr: String(sheet.rowSr) };
  (sheet.fields || []).forEach((f) => {
    if (f.rowKey) data[f.rowKey] = String(f.value ?? "");
  });
  sheet.answers.forEach((a, i) => {
    data[`Q${i + 1}`] = a.issue === "blank" ? "" : a.value;
  });
  return { tableName, data, sr: Number(sheet.sr) };
};

export const saveSheet = async (sheet, tableName) => {
  const res = await axiosApi.put(DF_REC_UPDATE, buildSheetPayload(sheet, tableName));
  return res.data;
};

// export const finalizeTest = async (tableName, sr) => {
//   const res = await axiosApi.put(DF_FINAL_UPDATE, { tableName, sr: Number(sr) });
//   return res.data;
// };