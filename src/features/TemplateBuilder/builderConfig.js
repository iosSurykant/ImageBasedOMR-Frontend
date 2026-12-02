export const SECTION_TYPES = {
  HEADER: "header",
  EXAM_INFO: "examInfo",
  OMR: "omr",
  FOOTER: "footer",
};
export const SECTION_LABELS = {
  header: "Header",
  examInfo: "Exam Information",
  omr: "OMR Section",
  footer: "Footer",
};
export const PAGE_SIZES = [
  { value: "A4", label: "A4", mm: "210 x 297", w: 210, h: 297 },
  { value: "Letter", label: "Letter", mm: "215.9 x 279.4 (8.5 x 11 in)", w: 215.9, h: 279.4 },
];

export const getPageSize = (value) =>
  PAGE_SIZES.find((p) => p.value === value) || PAGE_SIZES.find((p) => p.value === "A4");

export const A4_MAX_QUESTIONS = 150;
const A4_AREA = 210 * 297;
export const getMaxQuestions = (pageSize) => {
  const s = getPageSize(pageSize);
  return Math.round(A4_MAX_QUESTIONS * ((s.w * s.h) / A4_AREA));
};

export const HEADER_STYLES = [
  { value: "style1", label: "Style 01" },
  { value: "style2", label: "Style 02" },
];

// "form limit" = how many forms (fields) sit side by side in Exam Information. Max 4.
export const EXAM_COLUMN_OPTIONS = [2, 3, 4];
export const EXAM_MAX_FIELDS = 4;
export const getExamColumns = (c) => (EXAM_COLUMN_OPTIONS.includes(c?.columns) ? c.columns : 3);

// Number is the default data type; Custom shows one labelled bubble per column
export const FIELD_TYPES = [
  { value: "bubbleGrid", label: "Number" },
  { value: "date", label: "Date (DD/MM/YYYY)" },
  { value: "custom", label: "Custom" },
];

export const CUSTOM_MAX_CHARS = 12; // longest label of a Custom bubble, so the text stays inside the box
export const CUSTOM_MAX_COLUMNS = 10;
const CUSTOM_CHAR_W = 5; // width reserved per character (px at 8px font)
const CUSTOM_DEFAULTS = ["Male", "Female"];

/** Labels of a Custom field: exactly `cols` entries, each at most 12 characters. */
export const getCustomOptions = (f) => {
  const n = Math.max(1, Math.min(CUSTOM_MAX_COLUMNS, f.cols || 2));
  return Array.from({ length: n }, (_, i) => String(f.options?.[i] ?? CUSTOM_DEFAULTS[i] ?? `Option ${i + 1}`).slice(0, CUSTOM_MAX_CHARS));
};
/** Width inside the box: bubble column (11) + gap (4) + the longest label. */
export const customInnerWidth = (options) => 11 + 4 + Math.max(24, Math.max(...options.map((o) => o.length)) * CUSTOM_CHAR_W);

export const SIGNATURE_STYLES = [
  { value: "box", label: "Box" },
  { value: "line", label: "Line" },
  { value: "upper", label: "Upper" },
];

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
export const normalizeExamFields = (fields) =>
  (fields && fields.length ? fields : DEFAULT_EXAM_FIELDS)
    .filter((f) => f.enabled !== false)
    .map((f) => {
      const base = { type: "bubbleGrid", rows: 10, cols: 5, ...f };
      if (base.type === "gender") return { ...base, type: "custom", cols: 2, rows: 2 }; // older templates
      if (base.type === "custom") {
        const options = getCustomOptions(base);
        return { ...base, options, cols: options.length, rows: options.length };
      }
      return base;
    });

export const getOmrTotal = (c) =>
  Math.max(1, c.questions ?? (c.endQuestion ?? 100) - (c.startQuestion ?? 1) + 1);

export const getSignatures = (c) => {
  const n = c.signatureCount ?? (c.showSignature === false ? 0 : 2);
  return Array.from({ length: n }, (_, i) => c.signatures?.[i] ?? DEFAULT_SIGNATURES[i] ?? `Signature ${i + 1}`);
};

const newId = (prefix) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
export const newFieldId = () => newId("field");

/**
 * Changing the form limit (2 / 3 / 4) keeps the number of fields equal to the limit:
 *  - raising it brings back fields that were hidden earlier, then creates new empty ones
 *  - lowering it moves the extra fields to `spareFields` (not lost) so the row stays aligned
 * Returns the config patch for onChange().
 */
export const applyFormLimit = (config, limit) => {
  let list = [...(config.fields || [])];
  let spare = [...(config.spareFields || [])];
  if (list.length > limit) {
    spare = [...list.slice(limit), ...spare];
    list = list.slice(0, limit);
  }
  while (list.length < limit) {
    list.push(spare.length ? spare.shift() : { id: newFieldId(), label: `Field ${list.length + 1}`, type: "bubbleGrid", rows: 10, cols: 5 });
  }
  return { columns: limit, fields: list, spareFields: spare };
};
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

export const withAllConfigured = (page) => ({
  ...page,
  sections: page.sections.map((s) => ({ ...s, config: { ...s.config, configured: true } })),
});

export const createBlankLayout = () => ({
  id: null,
  name: "",
  pageSize: "A4",
  pages: [createBlankPage(true)],
});