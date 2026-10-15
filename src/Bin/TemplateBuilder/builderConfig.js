/**
 * TEMPLATE BUILDER CONFIG
 * Section names, option lists and the default layout for a new template.
 * Nothing here talks to the API.
 */

export const SECTION_TYPES = {
  HEADER: "header",
  EXAM_INFO: "examInfo",
  OMR: "omr",
  FOOTER: "footer",
};

// Label shown on the green tag of each section in the canvas / purple chip in the panel
export const SECTION_LABELS = {
  header: "Header",
  examInfo: "Exam Information",
  omr: "OMR Section",
  footer: "Footer",
};

// "Pages" dropdown (left of the canvas). w and h are millimetres.
// Keep A4 here: it is the fallback in getPageSize and the base for the question limit.
export const PAGE_SIZES = [
  { value: "A4", label: "A4", mm: "210 x 297", w: 210, h: 297 },
  { value: "Letter", label: "Letter", mm: "215.9 x 279.4 (8.5 x 11 in)", w: 215.9, h: 279.4 },
];

export const getPageSize = (value) =>
  PAGE_SIZES.find((p) => p.value === value) || PAGE_SIZES.find((p) => p.value === "A4");

// A4 holds up to 120 questions; other sheets hold in proportion to their area
// (A5 = 60, Letter = 116, A3 = 240, A2 = 480).
export const A4_MAX_QUESTIONS = 150;
const A4_AREA = 210 * 297;
export const getMaxQuestions = (pageSize) => {
  const s = getPageSize(pageSize);
  return Math.round(A4_MAX_QUESTIONS * ((s.w * s.h) / A4_AREA));
};

// "Header Preset" cards
export const HEADER_STYLES = [
  { value: "style1", label: "Style 01" },
  { value: "style2", label: "Style 02" },
];

// "Section Setting" cards of Exam Information
export const EXAM_COLUMN_OPTIONS = [2, 3, 4];

export const FIELD_TYPES = [
  { value: "bubbleGrid", label: "Bubble Grid" },
  { value: "date", label: "Date (DD/MM/YYYY)" },
];

// "Signature Style" cards of the footer
export const SIGNATURE_STYLES = [
  { value: "box", label: "Box" },
  { value: "line", label: "Line" },
  { value: "upper", label: "Upper" },
];

// Diameter of every bubble on the printed sheet and in the scanner JSON, in millimetres.
// One value for all fields (Exam Information and questions). Change it here.
export const BUBBLE_MM = 3.2;

export const OPTION_LETTERS = ["A", "B", "C", "D", "E", "F"];

export const DEFAULT_HEADER_FIELDS = [
  { id: "instituteName", label: "Institute Name", enabled: true },
  { id: "courseName", label: "Course Name", enabled: true },
  { id: "session", label: "Session", enabled: true },
  { id: "studentName", label: "Student Name", enabled: false },
];

const DEFAULT_EXAM_FIELDS = [
  { id: "rollNumber", label: "Roll Number", type: "bubbleGrid", rows: 10, cols: 5 },
  { id: "paperCode", label: "Paper Code", type: "bubbleGrid", rows: 10, cols: 5 },
  { id: "examDate", label: "Date of Exam", type: "date", rows: 10, cols: 8 },
];

export const DEFAULT_SIGNATURES = [
  "Signature of Student",
  "Signature of the Invigilator",
  "Signature of the Examiner",
  "Signature of the Supervisor",
];

/* ---------- readers that also understand templates saved with the old shape ---------- */

export const normalizeExamFields = (fields) =>
  (fields && fields.length ? fields : DEFAULT_EXAM_FIELDS)
    .filter((f) => f.enabled !== false)
    .map((f) => ({ type: "bubbleGrid", rows: 10, cols: 5, ...f }));

export const getOmrTotal = (c) =>
  Math.max(1, c.questions ?? (c.endQuestion ?? 100) - (c.startQuestion ?? 1) + 1);

export const getSignatures = (c) => {
  const n = c.signatureCount ?? (c.showSignature === false ? 0 : 2);
  return Array.from({ length: n }, (_, i) => c.signatures?.[i] ?? DEFAULT_SIGNATURES[i] ?? `Signature ${i + 1}`);
};

const newId = (prefix) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
export const newFieldId = () => newId("field");

/**
 * Sections of one page. Only the first page gets Header + Exam Information.
 * `configured: false` draws the green empty zone from the Figma until the user edits that section.
 */
export const createDefaultSections = (pageId, isFirstPage) => {
  const sections = [];

  if (isFirstPage) {
    sections.push({
      id: `${pageId}-header`,
      type: SECTION_TYPES.HEADER,
      config: {
        configured: false,
        style: "style1",
        title: "",
        subtitle: "",
        examTitle: "",
        logo: null,
        barcodeImage: null,
        fields: DEFAULT_HEADER_FIELDS.map((f) => ({ ...f })),
      },
    });
    sections.push({
      id: `${pageId}-examInfo`,
      type: SECTION_TYPES.EXAM_INFO,
      config: { configured: false, columns: 3, fields: DEFAULT_EXAM_FIELDS.map((f) => ({ ...f })) },
    });
  }

  sections.push({
    id: `${pageId}-omr`,
    type: SECTION_TYPES.OMR,
    config: { configured: false, title: "Question", questions: 100, startQuestion: 1, endQuestion: 100, rows: 3, columns: 6, options: 4, bubbleShape: "round" },
  });
  sections.push({
    id: `${pageId}-footer`,
    type: SECTION_TYPES.FOOTER,
    config: {
      configured: false,
      signatureStyle: "box",
      signatureCount: 2,
      signatures: DEFAULT_SIGNATURES.slice(0, 2),
    },
  });

  return sections;
};

export const createBlankPage = (isFirstPage = false) => {
  const id = newId("page");
  return { id, sections: createDefaultSections(id, isFirstPage) };
}; 
//This file is used to define the configuration for the template builder feature in the application. It includes constants for section types, labels, page sizes, field types, and default configurations for headers, exam information, and signatures. It also provides utility functions to normalize exam fields, calculate the total number of OMR questions, retrieve signatures, and create default sections and blank pages for the template builder.
export const withAllConfigured = (page) => ({
  ...page,
  sections: page.sections.map((s) => ({ ...s, config: { ...s.config, configured: true } })),
});

export const createBlankLayout = () => ({
  id: null,
  name: "", // the user must type a name before saving
  pageSize: "A4",
  pages: [createBlankPage(true)],
});