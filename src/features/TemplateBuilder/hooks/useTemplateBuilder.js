import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "react-hot-toast";
import { getTemplateLayout, saveTemplateLayout } from "../../../services/api/CDService"
import { createBlankPage, getMaxQuestions, getOmrTotal, SECTION_TYPES, SECTION_LABELS } from "../builderConfig";

export const MIN_ZOOM = 0.15;
export const MAX_ZOOM = 1.5;
const ZOOM_STEP = 0.1;

// react-hot-toast only has toast(), toast.success() and toast.error(). info() and warn()
// do not exist and throw "is not a function", so these helpers use the base toast with an icon.
const info = (msg) => toast(msg, { icon: "ℹ️" });
const warn = (msg) => toast(msg, { icon: "⚠️" });

/**
 * All state and actions of the Template Builder screen.
 * templateId comes from the URL: undefined = new template, otherwise open that one.
 */
const useTemplateBuilder = (templateId) => {
  const [layout, setLayout] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [activePageId, setActivePageId] = useState(null);
  const [selectedSectionId, setSelectedSectionId] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [showGrid, setShowGrid] = useState(true);
  const [previewMode, setPreviewMode] = useState(false);

  // After the first save of a NEW template the URL changes to /edit/:id.
  // The data is already on screen, so that one URL change must not reload it.
  const skipLoadFor = useRef(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getTemplateLayout(templateId);
      setLayout(data);
      setActivePageId(data.pages[0]?.id || null);
      setSelectedSectionId(data.pages[0]?.sections[0]?.id || null);
      setDirty(false);
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Could not load the template.");
    } finally {
      setLoading(false);
    }
  }, [templateId]);

  useEffect(() => {
    if (skipLoadFor.current !== null && skipLoadFor.current === String(templateId)) {
      skipLoadFor.current = null;
      return;
    }
    load();
  }, [load, templateId]);

  const activePage = layout?.pages.find((p) => p.id === activePageId) || layout?.pages[0] || null;
  const selectedSection = activePage?.sections.find((s) => s.id === selectedSectionId) || null;

  // apply a change to the layout and mark it as unsaved
  const change = (fn) => {
    setLayout((prev) => fn(prev));
    setDirty(true);
  };

  const setName = (name) => change((l) => ({ ...l, name }));

  const setPageSize = (pageSize) =>
    change((l) => {
      const max = getMaxQuestions(pageSize);
      let trimmed = false;
      const pages = l.pages.map((p) => ({
        ...p,
        sections: p.sections.map((s) => {
          if (s.type !== SECTION_TYPES.OMR || getOmrTotal(s.config) <= max) return s;
          trimmed = true;
          return { ...s, config: { ...s.config, questions: max, endQuestion: (s.config.startQuestion || 1) + max - 1 } };
        }),
      }));
      if (trimmed) info(`${pageSize} holds up to ${max} questions. The question count was reduced.`);
      return { ...l, pageSize, pages };
    });

  const updateSectionConfig = (sectionId, patch) => {
    // ignore calls that change nothing (e.g. clicking the option that is already selected),
    // so an untouched section stays a green empty zone and is not marked as edited
    const {...values } = patch;
    const current = layout.pages.flatMap((p) => p.sections).find((s) => s.id === sectionId);
    if (!current) return;
    const same = Object.keys(values).every((k) => JSON.stringify(current.config[k]) === JSON.stringify(values[k]));
    // an untouched (green) section is still revealed with its default values
    if (same && current.config.configured !== false) return;

    change((l) => ({
      ...l,
      pages: l.pages.map((p) => ({
        ...p,
        sections: p.sections.map((s) => (s.id === sectionId ? { ...s, config: { ...s.config, ...patch } } : s)),
      })),
    }));
  };

  /** Select a section. The first click on a green empty zone shows it with its default values
   *  (Exam Information: 3 columns with the bubbles, Question: 100 questions ...). */
  const selectSection = (sectionId) => {
    setSelectedSectionId(sectionId);
    setLayout((l) => {
      if (!l) return l;
      const empty = l.pages.some((p) => p.sections.some((s) => s.id === sectionId && s.config.configured === false));
      if (!empty) return l;
      return {
        ...l,
        pages: l.pages.map((p) => ({
          ...p,
          sections: p.sections.map((s) => (s.id === sectionId ? { ...s, config: { ...s.config, configured: true } } : s)),
        })),
      };
    });
  };

  const selectPage = (pageId) => {
    setActivePageId(pageId);
    const page = layout.pages.find((p) => p.id === pageId);
    setSelectedSectionId(page?.sections[0]?.id || null);
  };

  const addPage = () => {
    const page = createBlankPage(false);
    change((l) => ({ ...l, pages: [...l.pages, page] }));
    setActivePageId(page.id);
    setSelectedSectionId(page.sections[0].id);
  };

  const removePage = (pageId) => {
    if (layout.pages.length <= 1) return;
    if (!window.confirm("Delete this page?")) return;
    const remaining = layout.pages.filter((p) => p.id !== pageId);
    change((l) => ({ ...l, pages: remaining }));
    if (activePageId === pageId) {
      setActivePageId(remaining[0].id);
      setSelectedSectionId(remaining[0].sections[0]?.id || null);
    }
  };

  const zoomIn = () => setZoom((z) => Math.min(MAX_ZOOM, Math.round((z + ZOOM_STEP) * 10) / 10));
  const zoomOut = () => setZoom((z) => Math.max(MIN_ZOOM, Math.round((z - ZOOM_STEP) * 10) / 10));
  const toggleGrid = () => setShowGrid((g) => !g);
  const togglePreview = () => setPreviewMode((p) => !p);

  /** Saves the layout. Returns the saved result, or null if it failed. */
  const save = async () => {
    if (!layout.name.trim()) {
      warn("Please enter a template name");
      return null;
    }

    // every section must be opened / set up by the user before saving
    const pending = layout.pages.flatMap((p, i) =>
      p.sections
        .filter((s) => s.config.configured === false)
        .map((s) => `${SECTION_LABELS[s.type]}${layout.pages.length > 1 ? ` (Page ${i + 1})` : ""}`)
    );
    if (pending.length) {
      warn(`Please set up these sections before saving: ${pending.join(", ")}`);
      return null;
    }

    setSaving(true);
    try {
      const saved = await saveTemplateLayout(layout);
      if (String(saved.id) !== String(templateId ?? "")) skipLoadFor.current = String(saved.id);
      setLayout((l) => ({ ...l, id: saved.id ?? l.id, server: { ...(l.server || {}), ...(saved.server || {}) } }));
      setDirty(false);
      toast.success("Template saved successfully");
      return saved;
    } catch (err) {
      const message = err?.response?.data?.message || err?.message || "Failed to save template";
      console.error(message);
      toast.error(message);
      return null;
    } finally {
      setSaving(false);
    }
  };

  return {
    layout, loading, error, saving, dirty, zoom, showGrid, previewMode,
    activePage, selectedSection,
    reload: load,
    setName, setPageSize, updateSectionConfig,
    selectPage, addPage, removePage,
    selectSection,
    setZoom, zoomIn, zoomOut, toggleGrid, togglePreview,
    save,
  };
};

export default useTemplateBuilder;