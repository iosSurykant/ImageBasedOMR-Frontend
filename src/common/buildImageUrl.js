const BACKEND_URL = (process.env.REACT_APP_BACKEND_URL || window.location.origin)
  .replace(/\/+$/, "")
  .replace(/\/api$/i, "");

const safeDecode = (s) => {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
};

export const buildImageUrl = (rawPath = "", baseUrl = BACKEND_URL) => {
  if (!rawPath) return "";

  let p = String(rawPath).trim().replace(/\\/g, "/");
  p = p.replace(/^https?:\/\/[^/]+/i, "");
  const i = p.indexOf("wFileManager");
  if (i > 0) p = p.slice(i); 
  p = p.replace(/^\/+/, "");

  const encoded = p
    .split("/")
    .map((part) => encodeURIComponent(safeDecode(part)))
    .join("/");

  return `${baseUrl.replace(/\/+$/, "")}/${encoded}`;
};

export default buildImageUrl;