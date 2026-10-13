import axiosApi from "Interceptor/axios";
import * as url from "./url_helper";
import { createBlankLayout } from "features/TemplateBuilder/builderConfig";

/**
 * CUSTOM-DESIGN API LAYER (list, open, save, delete)
 * USE_MOCK = true  -> works without a backend. Saved designs are kept in this
 *                     browser (localStorage), so Edit reopens them with all details,
 *                     also after a page refresh.
 * USE_MOCK = false -> real calls. Add these keys to InitializeURL.js:
 *   LIST_CUSTOM_DESIGN, GET_CUSTOM_DESIGN, SAVE_CUSTOM_DESIGN, DELETE_CUSTOM_DESIGN
 *   The backend must store and return the whole layout (name, pageSize, pages).
 */
export const USE_MOCK = true;

const wait = (ms = 300) => new Promise((r) => setTimeout(r, ms));
const daysAgo = (n) => new Date(Date.now() - n * 86400000).toISOString();

// ---------------- mock data ----------------
// Sample rows have no saved layout (layout: null), so Edit on them opens a blank
// sheet that only carries the name. Save one and it keeps its details from then on.
const SEED = [
  { id: "cd-1", name: "Sharda University - B. Tech I Sem", createdBy: "Admin", updatedAt: daysAgo(2), layout: null },
  { id: "cd-2", name: "Dr. C.V. Raman University - Direct Design", createdBy: "Admin", updatedAt: daysAgo(4), layout: null },
  { id: "cd-3", name: "OMR Sheet - Class 12 Mathematics", createdBy: "Admin", updatedAt: daysAgo(7), layout: null },
  { id: "cd-4", name: "OMR Sheet - Class 10 Science", createdBy: "Admin", updatedAt: daysAgo(9), layout: null },
  { id: "cd-5", name: "Agra University - M. Sc II Sem", createdBy: "Admin", updatedAt: daysAgo(14), layout: null },
  { id: "cd-6", name: "Delhi Technical University - Entrance", createdBy: "Admin", updatedAt: daysAgo(21), layout: null },
  { id: "cd-7", name: "Lucknow University - B. Com I Sem", createdBy: "Admin", updatedAt: daysAgo(35), layout: null },
  { id: "cd-8", name: "Banaras Hindu University - Mock Test", createdBy: "Admin", updatedAt: daysAgo(60), layout: null },
  { id: "cd-9", name: "Jamia Millia Islamia - Practice Sheet", createdBy: "Admin", updatedAt: daysAgo(90), layout: null },
];

const STORE_KEY = "customDesignMock.v1";

const readStore = () => {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return Array.isArray(parsed) ? parsed : null;
  } catch (e) {
    return null;
  }
};

let designs = readStore() || SEED;

// A logo or barcode image saved as base64 can be large; if the browser refuses
// (storage full) the design still works until the page is refreshed.
const persist = () => {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(designs));
  } catch (e) {
    console.warn("[custom-design] could not keep the saved design in the browser:", e);
  }
};

// ---------------- API ----------------

/** List with search + paging. Returns { record: [{ id, name, createdBy, updatedAt, thumbnail? }], count } */
export const getCustomDesignList = async ({ search = "", page = 1, range = 6 } = {}) => {
  if (!USE_MOCK) {
    const urls = await url.getUrls();
    const res = await axiosApi.post(urls.LIST_CUSTOM_DESIGN, { search, page, range });
    return { record: res.data?.record || [], count: res.data?.count || 0 };
  }

  await wait();
  const q = search.trim().toLowerCase();
  const filtered = designs.filter((d) => !q || d.name.toLowerCase().includes(q));
  const start = (page - 1) * range;
  return {
    record: filtered.slice(start, start + range).map(({ layout, ...row }) => row),
    count: filtered.length,
  };
};

/** Open one design. No id -> a new blank layout. */
export const getTemplateLayout = async (id) => {
  if (!USE_MOCK) {
    const urls = await url.getUrls();
    const res = await axiosApi.get(`${urls.GET_CUSTOM_DESIGN}?id=${encodeURIComponent(id)}`);
    return res.data?.data ?? res.data;
  }

  await wait();
  if (!id) return createBlankLayout();
  const found = designs.find((d) => String(d.id) === String(id));
  if (!found) throw new Error("Template not found.");
  // saved layout when there is one; sample rows only have a name
  return found.layout || { ...createBlankLayout(), id: found.id, name: found.name };
};

/** Save (create when layout.id is empty, update otherwise). Returns the saved layout. */
export const saveTemplateLayout = async (layout) => {
  if (!USE_MOCK) {
    const urls = await url.getUrls();
    const res = await axiosApi.post(urls.SAVE_CUSTOM_DESIGN, layout);
    return res.data?.data ?? res.data;
  }

  await wait();
  const id = layout.id || `cd-${Date.now()}`;
  const row = { id, name: layout.name, createdBy: "Admin", updatedAt: new Date().toISOString(), layout: { ...layout, id } };
  designs = designs.some((d) => String(d.id) === String(id))
    ? designs.map((d) => (String(d.id) === String(id) ? { ...d, ...row } : d))
    : [row, ...designs];
  persist();
  return row.layout;
};

/** Delete one design. */
export const deleteCustomDesign = async (id) => {
  if (!USE_MOCK) {
    const urls = await url.getUrls();
    const res = await axiosApi.delete(`${urls.DELETE_CUSTOM_DESIGN}?id=${encodeURIComponent(id)}`);
    return res.data;
  }

  await wait();
  designs = designs.filter((d) => String(d.id) !== String(id));
  persist();
  return { id };
};