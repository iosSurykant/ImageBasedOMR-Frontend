import { getTemplateLayout } from "../../services/api/CDService";
import { downloadPage } from "./exportPagePng";

/** Downloads every page of a layout (png / jpeg / pdf) at real paper size, 300 DPI. */
export const downloadTemplateLayout = async (layout, format = "png") => {
  const size = layout.pageSize || "A4";
  const safeName = (layout.name || "omr-sheet").trim().replace(/[^\w-]+/g, "_");
  for (let i = 0; i < layout.pages.length; i += 1) {
    await downloadPage(layout.pages[i], size, `${safeName}_${size}_page${i + 1}`, format);
  }
};

/** Used by the Template List: loads the template by id, then downloads it. */
export const downloadTemplateById = async (id, format = "png") => {
  const layout = await getTemplateLayout(id);
  await downloadTemplateLayout(layout, format);
};