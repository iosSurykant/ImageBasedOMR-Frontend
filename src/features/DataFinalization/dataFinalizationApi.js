import axiosApi from "Interceptor/axios";
import { getUrls } from "helper/url_helper";
import buildImageUrl from "common/buildImageUrl";

// QC is set by the backend itself on every update, so we never send it. Reading is tolerant: true, "true", "True", "Y", "YES", "1" all mean the sheet is checked
const isQcDone = (v) => v === true || ["Y", "YES", "TRUE", "1"].includes(String(v ?? "").trim().toUpperCase());

const pick = (obj, ...names) => {
  if (!obj || typeof obj !== "object") return undefined;
  const keys = Object.keys(obj);
  for (const n of names) {
    const key = keys.find((k) => k.toLowerCase() === n.toLowerCase());
    if (key !== undefined && obj[key] !== null && obj[key] !== undefined) return obj[key];
  }
  return undefined;
};

const fullUrl = (urls, path) => {
  const p = String(path);
  return /^https?:\/\//i.test(p) ? p : `${String(urls.MAIN_URL).replace(/\/+$/, "")}/${p.replace(/^\/+/, "")}`;
};

const toList = (data) => (Array.isArray(data) ? data : pick(data, "records", "record", "data", "result") || []);

const REMARK_KEYS = "UserEmailId|UserRole|TemplateId|TestName|TableName";

const parseRemark = (remark) => {
  const text = String(remark || "");
  const re = new RegExp(`(?:^|,)(${REMARK_KEYS})-`, "g");
  const found = [];
  let m = re.exec(text);
  while (m) {
    found.push({ key: m[1], start: m.index + m[0].length, from: m.index });
    m = re.exec(text);
  }
  const out = {};
  found.forEach((f, i) => {
    const end = i + 1 < found.length ? found[i + 1].from : text.length;
    out[f.key] = text.slice(f.start, end).trim();
  });
  return out;
};

const capitalize = (s) => {
  const t = String(s || "").trim();
  return t ? t.charAt(0).toUpperCase() + t.slice(1).toLowerCase() : "";
};

const formatDate = (value) => {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value || "");
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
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

export const getFinalizationList = async () => {
  const urls = await getUrls();
  if (!urls.DF_LIST) throw new Error("DF_LIST is missing in InitializeURL.js");
  const res = await axiosApi.get(fullUrl(urls, urls.DF_LIST), { params: { Sr: 0 } });
  return toList(res.data).map(mapRow);
};

const mapAnswer = (v) => {
  const value = String(v ?? "").trim().toUpperCase();
  if (!value) return { value: "-", issue: "blank" };
  if (value.length > 1) return { value, issue: "multiple" };
  return { value, issue: null };
};

const questionKeys = (s) =>
  Object.keys(s)
    .filter((k) => /^Q\d+$/i.test(k))
    .sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)));

const baseName = (path) => String(path || "").replace(/\\/g, "/").split("/").pop();

const mapSheet = (s, i, title, parentSr) => {
  const rawFile = pick(s, "fileName");
  return {
    id: pick(s, "id") ?? i + 1,
    sr: parentSr, // Root template sr number (e.g., 1022)
    rowSr: pick(s, "sr"), // Local sheet row sr/index (e.g., "1")
    fileName: baseName(rawFile),
    imageUrl: buildImageUrl(rawFile),
    template: title,
    createdBy: pick(s, "userName") || "",
    scanTime: pick(s, "liveTime") || "",
    rollNumber: String(pick(s, "Roll Number", "Roll Number") ?? ""),
    paperCode: String(pick(s, "post code", "paperCode") ?? ""),
    status: isQcDone(pick(s, "qc")) ? "Complete" : "Pending",
    answers: questionKeys(s).map((k) => mapAnswer(s[k])),
  };
};

export const getFinalizationTest = async (sr) => {
  const urls = await getUrls();
  const res = await axiosApi.get(fullUrl(urls, urls.DF_LIST), { params: { Sr: sr } });
  const rows = toList(res.data);
  if (!rows.length) throw new Error("No scanned sheets were found for this test.");
  const tableName = String(pick(res.data, "tableName") || "");
  const title = tableName.split("_")[3] || "Scanned Sheets";
  
  // Pass template sr down to mapSheet
  const sheets = rows.map((r, i) => mapSheet(r, i, title, sr));
  
  const firstOpen = sheets.findIndex((s) => s.status !== "Complete");
  return {
    sr,
    tableName,
    testId: pick(rows[0], "testId") ?? 0,
    title,
    templateName: title,
    sheets,
    startIndex: firstOpen === -1 ? 0 : firstOpen,
  };
};

export const saveSheet = async (sheet, tableName) => {
  const urls = await getUrls();
  const data = {
    Sr: String(sheet.rowSr), // Keeps the local row index inside data
    "Roll Number": String(sheet.rollNumber),
  };
  sheet.answers.forEach((a, i) => {
    data[`Q${i + 1}`] = a.issue === "blank" ? "" : a.value;
  });

  const payload = {
    tableName,
    data,
    sr: Number(sheet.sr), // Correctly sends the template sr (e.g., 1022) at the root level
  };

  const res = await axiosApi.put(fullUrl(urls, urls.DF_REC_UPDATE), payload);
  return res.data;
};