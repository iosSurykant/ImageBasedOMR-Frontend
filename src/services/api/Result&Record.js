import axiosApi from "../../Interceptor/axios";

export const getDBRecords = async ({
  fileName = "",
  doesDownload = false,
  pageNo = 1,
  records = 10,
} = {}) => {
  const params = new URLSearchParams();
  if (fileName) params.set("fileName", fileName);
  params.set("doesDownload", String(Boolean(doesDownload)));
  params.set("pageNo", String(pageNo));
  params.set("records", String(records));

  const baseUrl = `${import.meta.env.VITE_BACKEND_URL}api/showRecord/GetDB_Rec`;
  return axiosApi.get(`${baseUrl}?${params.toString()}`, {
    responseType: doesDownload ? "blob" : "json",
  });
};

const triggerBrowserDownload = (blob, fileName) => {
  const blobUrl = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = blobUrl;
  link.setAttribute("download", fileName);
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => window.URL.revokeObjectURL(blobUrl), 1000);
};

export const downloadDBRecordFile = async (fileName) => {
  const res = await getDBRecords({
    fileName,
    doesDownload: true,
    pageNo: 1,
    records: 1000,
  });
  console.log("Download response:", res);

  const data = res?.data;
  const disposition = res?.headers?.["content-disposition"] || "";
  const match =
    disposition.match(/filename\*=UTF-8''([^;\n]+)/i) ||
    disposition.match(/filename="?([^";\n]+)"?/i);

  const fallbackBase = (fileName || "Scanned_Record").replace(/\.[^/.]+$/, "");

  // Case 1: Backend returned a Blob
  if (data instanceof Blob) {
    // Sometimes servers return JSON error/URL inside a text/json Blob
    if (data.type?.includes("application/json")) {
      const text = await data.text();
      const json = JSON.parse(text);
      const fileUrl = json?.fileUrl || json?.downloadUrl || json?.url;
      if (fileUrl) {
        const fileRes = await fetch(fileUrl);
        const fetchedBlob = await fileRes.blob();
        triggerBrowserDownload(fetchedBlob, match?.[1] ? decodeURIComponent(match[1].trim()) : `${fallbackBase}.csv`);
        return;
      }
      throw new Error(json?.message || "Unexpected JSON response on download");
    }

    const ext = data.type?.includes("spreadsheetml")
      ? ".xlsx"
      : data.type?.includes("csv")
      ? ".csv"
      : ".csv";
    const finalName = match?.[1] ? decodeURIComponent(match[1].trim()) : `${fallbackBase}${ext}`;
    triggerBrowserDownload(data, finalName);
    return;
  }

  // Case 2: Interceptor already unwrapped JSON object/string
  if (typeof data === "object" && data !== null) {
    const fileUrl = data.fileUrl || data.downloadUrl || data.url;
    if (fileUrl) {
      const fileRes = await fetch(fileUrl);
      const fetchedBlob = await fileRes.blob();
      triggerBrowserDownload(fetchedBlob, match?.[1] ? decodeURIComponent(match[1].trim()) : `${fallbackBase}.csv`);
      return;
    }
  }

  throw new Error("Empty or unsupported download response");
};

export const deleteDBRecords = async (deleteName) => {
  const endpoint = `${import.meta.env.VITE_BACKEND_URL}api/showRecord/Delete_Rec?deleteName=${encodeURIComponent(deleteName)}`;
  return await axiosApi.delete(endpoint);
};