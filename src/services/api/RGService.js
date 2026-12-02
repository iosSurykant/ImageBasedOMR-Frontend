import axiosApi from "../../Interceptor/axios";
import { toast } from "react-hot-toast";

const ENDPOINTS = {
  getDbRecords: "api/showRecord/GetDB_Rec",
  generateResult: "api/ResultGenration/GenerateResultExcel2",
  deleteDbRecord: "api/showRecord/Del_DB_Rec",
};

const serverMessage = async (error) => {
  const data = error?.response?.data;
  if (data instanceof Blob) {
    try {
      return await data.text();
    } catch {
      return "";
    }
  }

  return typeof data === "string" ? data : data?.message || data?.title || "";
};

export const getDBRecords = async (fileName = "") => {
  const res = await axiosApi.get(ENDPOINTS.getDbRecords, {
    params: fileName ? { fileName } : undefined,
  });

  return res.data;
};

export const deleteDBRecords = async (fileName) => {
  const res = await axiosApi.delete(ENDPOINTS.deleteDbRecord, {
    params: { fileName },
  });
  return res.data;
};

export const fetchCsvHeader = async (file) => {
  const name = (file?.name || "").toLowerCase();
  if (!name.endsWith(".csv")) {
    throw new Error("Excel answer keys need the xlsx package. Save the key as .csv or install xlsx.");
  }

  const text = await file.text();
  const firstLine = text.replace(/^\uFEFF/, "").split(/\r?\n/, 1)[0] || "";
  const headers = [];
  let field = "";
  let quoted = false;

  for (let i = 0; i < firstLine.length; i++) {
    const c = firstLine[i];

    if (quoted) {
      if (c === '"' && firstLine[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') {
        quoted = false;
      } else {
        field += c;
      }
    } else if (c === '"') {
      quoted = true;
    } else if (c === ",") {
      headers.push(field.trim());
      field = "";
    } else {
      field += c;
    }
  }

  headers.push(field.trim());
  return headers.filter(Boolean);
};

export const generateResultExcel2 = async (formData) => {
  try {
    const res = await axiosApi.post(
      ENDPOINTS.generateResult,
      formData,
      { responseType: "blob" }
    );

    const type = res.data?.type || "";

    if (type.includes("json")) {
      return JSON.parse(await res.data.text());
    }

    return res.data;
  } catch (error) {
    toast.error(
      (await serverMessage(error)) || "Could not generate the result."
    );

    throw error;
  }
};