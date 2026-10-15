import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
  fetchCsvHeader,
  generateResultExcel2,
  getDBRecords,
} from "helper/ResultGenerationHelper";
import "./ResultUI.css";

// ─── Constants ───────────────────────────────────────────────────────────────
const ALLOWED_EXT = [".csv", ".xlsx", ".xls"];
const MAX_FILE_MB = 10;
const MARK_REGEX = /^\d+(\.\d+)?$/; // non-negative decimal
const SUBJECT_COLORS = [
  "#2457e6",
  "#0e9f8e",
  "#e08a1e",
  "#b04ad6",
  "#d6456b",
  "#5b7083",
];

// ─── Pure helpers (kept outside the component) ──────────────────────────────
const getNum = (q) => Number(String(q).replace(/\D/g, ""));

/** Strip hidden BOM / zero-width characters and surrounding spaces from a header. */
const cleanHeader = (v) =>
  String(v).replace(/[\u200B-\u200D\uFEFF]/g, "").trim();

const isQuestionCol = (h) => /^q\d+$/i.test(h.trim());

const getExt = (name = "") => name.slice(name.lastIndexOf(".")).toLowerCase();

const formatSize = (bytes) =>
  bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

/**
 * GetDB_Rec returns { state, queryResult: [{ folderName, dateTime, fileName, … }] }.
 * value = fileName (sent as BubbleTableName), label = readable folder + date.
 */
const normalizeTables = (res) => {
  const list = Array.isArray(res)
    ? res
    : res?.queryResult || res?.data || res?.tables || res?.result || [];
  return list
    .map((t) => {
      if (typeof t === "string") return { value: t, label: t };
      const value = t?.fileName || t?.name || t?.tableName || t?.TABLE_NAME;
      if (!value) return null;
      const label =
        t?.folderName
          ? `${t.folderName}`
          : value;
      return { value, label };
    })
    .filter(Boolean);
};

/** Column names of a table = keys of its rows (GetDB_Rec?fileName=<table>). */
const extractColumns = (res) => {
  const rows = Array.isArray(res)
    ? res
    : res?.queryResult || res?.data || res?.records || res?.result || [];
  const cols = new Set();
  rows.slice(0, 20).forEach((r) => {
    if (r && typeof r === "object") Object.keys(r).forEach((k) => cols.add(k));
  });
  return [...cols];
};

/** Proper CSV parser (handles quoted commas, quotes and \r\n). */
const parseCsv = (text) => {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') {
        inQuotes = false;
      } else {
        field += c;
      }
    } else if (c === '"') {
      inQuotes = true;
    } else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += c;
    }
  }
  if (field !== "" || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((cell) => cell !== ""));
};

const rowsToCsvBlob = (headers, rows) => {
  const esc = (v) => {
    const s = v == null ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [
    headers.map(esc).join(","),
    ...rows.map((r) => headers.map((h) => esc(r[h])).join(",")),
  ];
  return new Blob([lines.join("\n")], { type: "text/csv" });
};

/**
 * Turns whatever GenerateResultExcel2 returns (CSV text, xlsx blob or JSON rows)
 * into { headers, tableData, blob } for the result table page.
 */
const toResult = async (data) => {
  // JSON rows
  const jsonRows = Array.isArray(data) ? data : data?.data || data?.rows;
  if (Array.isArray(jsonRows) && !(data instanceof Blob)) {
    const headers = jsonRows.length ? Object.keys(jsonRows[0]) : [];
    return {
      headers,
      tableData: jsonRows,
      blob: rowsToCsvBlob(headers, jsonRows),
    };
  }

  const buffer =
    data instanceof Blob
      ? await data.arrayBuffer()
      : data instanceof ArrayBuffer
        ? data
        : null;

  // .xlsx files are zip archives → start with "PK". Not supported in the list view.
  if (buffer) {
    const b = new Uint8Array(buffer, 0, 2);
    if (b[0] === 0x50 && b[1] === 0x4b) {
      throw new Error(
        "The server returned an Excel file. Ask the backend for CSV output.",
      );
    }
  }

  const text = buffer ? new TextDecoder().decode(buffer) : String(data ?? "");
  const [head = [], ...body] = parseCsv(text);
  const headers = head.map((h) => h.trim());
  const tableData = body.map((r) => {
    const obj = {};
    headers.forEach((h, i) => (obj[h] = r[i] ?? ""));
    return obj;
  });
  return { headers, tableData, blob: new Blob([text], { type: "text/csv" }) };
};

/**
 * Builds the `questions` param. ONE place to change if the backend expects a
 * different string format (e.g. "Maths:1-20,Physics:21-40").
 */
const buildQuestionsParam = (list) =>
  JSON.stringify(
    list.map((q) => ({ subject: q.subject, startQ: q.startQ, endQ: q.endQ })),
  );

// ─── Small presentational pieces ─────────────────────────────────────────────
const Icon = ({ name, size = 18 }) => {
  const paths = {
    upload: "M12 16V4m0 0l-4 4m4-4l4 4M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3",
    file: "M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8l-5-5zm0 0v5h5",
    close: "M6 6l12 12M18 6L6 18",
    trash: "M4 7h16M10 11v6m4-6v6M6 7l1 12a1 1 0 001 1h8a1 1 0 001-1l1-12M9 7V4h6v3",
    check: "M5 12.5l4.5 4.5L19 7.5",
    plus: "M12 5v14M5 12h14",
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
};

const FieldError = ({ message }) =>
  message ? (
    <p className="rg-error" role="alert">
      {message}
    </p>
  ) : null;

const StepHead = ({ n, done, title, hint, optional }) => (
  <div className="rg-step-head">
    <span className="rg-badge">{done ? <Icon name="check" size={15} /> : n}</span>
    <div>
      <h2 className="rg-step-title">{title}</h2>
      {hint && <p className="rg-step-hint">{hint}</p>}
    </div>
    {optional && <span className="rg-optional">Optional</span>}
  </div>
);

// ─── Component ───────────────────────────────────────────────────────────────
const ResultGenerateUI = () => {
  const navigate = useNavigate();

  // Inputs
  const [keyFile, setKeyFile] = useState(null);
  const [ansKeyHeaders, setAnsKeyHeaders] = useState([]);
  const [tables, setTables] = useState([]);
  const [tableName, setTableName] = useState("");
  const [selectedKey, setSelectedKey] = useState("");
  const [positive, setPositive] = useState("1");
  const [negative, setNegative] = useState("0");
  const [percentage, setPercentage] = useState(false);
  const [grade, setGrade] = useState(false);

  // Extra headers (checked columns of the selected table)
  const [extraHeaders, setExtraHeaders] = useState([]);

  // Subject range builder
  const [subject, setSubject] = useState("");
  const [startQ, setStartQ] = useState("");
  const [endQ, setEndQ] = useState("");
  const [questionList, setQuestionList] = useState([]);

  // UI state
  const [errors, setErrors] = useState({});
  const [tablesLoading, setTablesLoading] = useState(false);
  const [tablesError, setTablesError] = useState("");
  const [keyLoading, setKeyLoading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [tableColumns, setTableColumns] = useState([]);
  const [columnsLoading, setColumnsLoading] = useState(false);
  const [columnsError, setColumnsError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const setError = (field, msg) =>
    setErrors((prev) => ({ ...prev, [field]: msg }));

  // ── Load bubble-scan tables ────────────────────────────────────────────────
  const loadTables = async () => {
    setTablesLoading(true);
    setTablesError("");
    try {
      const res = await getDBRecords(); // GET api/showRecord/GetDB_Rec
      const list = normalizeTables(res);
      setTables(list);
      if (list.length === 0) setTablesError("No saved scan tables found.");
    } catch (err) {
      console.error("Error loading tables:", err);
      setTablesError("Could not load scan tables.");
    } finally {
      setTablesLoading(false);
    }
  };

  useEffect(() => {
    loadTables();
  }, []);

  // ── Load columns of the selected table ─────────────────────────────────────
  const loadTableColumns = async (name) => {
    setTableColumns([]);
    setSelectedKey("");
    setExtraHeaders([]);
    setColumnsError("");
    if (!name) return;

    setColumnsLoading(true);
    try {
      const res = await getDBRecords(name); // GET GetDB_Rec?fileName=<table>
      const cols = extractColumns(res);
      setTableColumns(cols);
      if (cols.length === 0) setColumnsError("This table has no columns to select.");
    } catch (err) {
      console.error("Error loading table columns:", err);
      setColumnsError("Could not load the table columns. Select the table again.");
    } finally {
      setColumnsLoading(false);
    }
  };

  // ── Answer key upload ──────────────────────────────────────────────────────
  const processKeyFile = async (file) => {
    if (!file) return;

    if (!ALLOWED_EXT.includes(getExt(file.name))) {
      setError("keyFile", "Invalid file type. Upload a .csv, .xlsx or .xls file.");
      return;
    }
    if (file.size > MAX_FILE_MB * 1024 * 1024) {
      setError("keyFile", `File is too large. Maximum size is ${MAX_FILE_MB} MB.`);
      return;
    }

    setKeyLoading(true);
    try {
      // Clean hidden BOM / zero-width characters (common in Excel exports)
      // so "\uFEFFQ1" is read as "Q1".
      const headers = ((await fetchCsvHeader(file)) || []).map(cleanHeader);
      if (headers.length === 0) {
        setError("keyFile", "No column headers found in this file.");
        return;
      }
      if (!headers.some((h) => h.toLowerCase().startsWith("q"))) {
        setError(
          "keyFile",
          "No question columns (Q1, Q2, …) found in the answer key.",
        );
        return;
      }
      setKeyFile(file);
      setAnsKeyHeaders(headers);
      setErrors((prev) => ({ ...prev, keyFile: "" }));
      // Reset anything that depended on the previous key file
      setQuestionList([]);
      setStartQ("");
      setEndQ("");
    } catch (err) {
      console.error("Error reading key file:", err);
      setError("keyFile", "Could not read this file. Check the format and try again.");
    } finally {
      setKeyLoading(false);
    }
  };

  const handleKeyFile = (e) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // allow re-selecting the same file
    processKeyFile(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    if (!keyLoading) processKeyFile(e.dataTransfer.files?.[0]);
  };

  const clearKeyFile = () => {
    setKeyFile(null);
    setAnsKeyHeaders([]);
    setQuestionList([]);
    setStartQ("");
    setEndQ("");
  };

  // ── Question ranges ────────────────────────────────────────────────────────
  const questionHeaders = useMemo(
    () =>
      ansKeyHeaders
        .filter((h) => h.toLowerCase().startsWith("q"))
        .sort((a, b) => getNum(a) - getNum(b)),
    [ansKeyHeaders],
  );

  /** question number → index of the subject that owns it */
  const ownerMap = useMemo(() => {
    const map = new Map();
    questionList.forEach((q, idx) => {
      for (let i = getNum(q.startQ); i <= getNum(q.endQ); i++) map.set(i, idx);
    });
    return map;
  }, [questionList]);

  const previewSet = useMemo(() => {
    const set = new Set();
    if (startQ && endQ)
      for (let i = getNum(startQ); i <= getNum(endQ); i++) set.add(i);
    return set;
  }, [startQ, endQ]);

  const assignedCount = ownerMap.size;

  const handleAddSubject = () => {
    const name = subject.trim();
    let msg = "";

    if (!keyFile) msg = "Upload the answer key first.";
    else if (!name) msg = "Enter a subject name.";
    else if (!startQ || !endQ) msg = "Select the start and end question.";
    else if (
      questionList.some((q) => q.subject.toLowerCase() === name.toLowerCase())
    )
      msg = `Subject "${name}" is already added.`;
    else {
      const s = getNum(startQ);
      const e = getNum(endQ);
      if (s > e) msg = "Start question must not be after the end question.";
      else {
        for (let i = s; i <= e; i++) {
          if (ownerMap.has(i)) {
            msg = `Question ${i} already belongs to another subject.`;
            break;
          }
        }
      }
    }

    if (msg) {
      setError("ranges", msg);
      return;
    }

    setQuestionList((prev) =>
      [...prev, { subject: name, startQ, endQ }].map((item, i) => ({
        ...item,
        id: i + 1,
      })),
    );
    setSubject("");
    setStartQ("");
    setEndQ("");
    setError("ranges", "");
  };

  const handleDeleteSubject = (id) => {
    if (!window.confirm("Remove this subject range?")) return;
    setQuestionList((prev) =>
      prev.filter((q) => q.id !== id).map((q, i) => ({ ...q, id: i + 1 })),
    );
  };

  // ── Extra headers ──────────────────────────────────────────────────────────
  const toggleHeader = (h) =>
    setExtraHeaders((prev) =>
      prev.includes(h) ? prev.filter((x) => x !== h) : [...prev, h],
    );

  // Q1..Qn answer columns are never offered as key or extra columns.
  const selectableColumns = tableColumns.filter((h) => !isQuestionCol(h));
  // The student key is added by the server, so it is not offered here.
  const headerOptions = selectableColumns.filter((h) => h !== selectedKey);

  const allHeadersChecked =
    headerOptions.length > 0 && extraHeaders.length === headerOptions.length;

  const toggleAllHeaders = () =>
    setExtraHeaders(allHeadersChecked ? [] : [...headerOptions]);

  // ── Validate + submit ──────────────────────────────────────────────────────
  const validate = () => {
    const e = {};
    if (!keyFile) e.keyFile = "Upload the answer key (.csv, .xlsx or .xls).";
    if (!tableName) e.tableName = "Select a bubble scan table.";
    // The student key is a column of the scan TABLE (chosen from tableColumns),
    // not of the answer key. The key file only holds Q1..Qn, so it is not
    // checked against selectedKey here.
    if (!selectedKey) e.selectedKey = "Select the key that identifies each student.";
    if (!MARK_REGEX.test(String(positive).trim()))
      e.positive = "Enter a valid number, e.g. 1 or 0.25.";
    if (!MARK_REGEX.test(String(negative).trim()))
      e.negative = "Enter a valid number, e.g. 0 or 0.25.";
    if (questionList.length === 0)
      e.ranges =
        subject.trim() && startQ && endQ
          ? `Click "Add subject" to save "${subject.trim()}" (${startQ} to ${endQ}) first.`
          : "Add at least one subject with a question range.";
    setErrors(e);
    return e; // empty object = valid
  };

  const handleProcess = async () => {
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      console.warn("Validation failed:", errs);
      toast.warn(`Cannot generate. ${Object.values(errs).join(" ")}`);
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("AnswerKey", keyFile);
      formData.append("BubbleTableName", tableName);
      formData.append("selectedKey", selectedKey);
      formData.append("questions", buildQuestionsParam(questionList));
      formData.append("positive", Number(positive));
      formData.append("negative", Number(negative));
      formData.append("percentage", percentage);
      formData.append("grade", grade);
      // Comma-separated extra columns. The server already adds the student
      // key as the first result column, so it is not sent here. The Q columns
      // are not shown as chips, but they are always sent so the result list can show them.
      const headersToSend = [
        ...extraHeaders.filter((h) => h !== selectedKey),
        ...tableColumns.filter(isQuestionCol),
      ];
      if (headersToSend.length > 0)
        formData.append("selectedHeaders", headersToSend.join(","));

      const data = await generateResultExcel2(formData);
      const { headers, tableData, blob } = await toResult(data);

      if (!tableData.length) {
        toast.warn("The result is empty. Check the table and answer key.");
        return;
      }

      navigate("/app/result-table", {
        state: { tableHeaders: headers, tableData, resultBlob: blob },
      });
    } catch (err) {
      // generateResultExcel2 already toasts the server's message.
      // Only toast here for failures that happened after the request (parsing).
      console.error("Error generating result:", err);
      if (!err?.response)
        toast.error(err?.message || "Could not read the generated result.");
    } finally {
      setSubmitting(false);
    }
  };

  // ── Derived UI state ───────────────────────────────────────────────────────
  const tableLabel = tables.find((t) => t.value === tableName)?.label;
  const step1Done = !!(keyFile && tableName && selectedKey);
  const step2Done = questionList.length > 0;
  const rangeInProgress = !!(subject.trim() || startQ || endQ);

  const checklist = [
    { ok: !!keyFile, label: "Answer key", value: keyFile?.name },
    { ok: !!tableName, label: "Scan table", value: tableLabel },
    { ok: !!selectedKey, label: "Student key", value: selectedKey },
    {
      ok: step2Done,
      label: "Subject ranges",
      value: step2Done
        ? `${questionList.length} subject${questionList.length > 1 ? "s" : ""}`
        : "",
    },
  ];

  // ── UI ─────────────────────────────────────────────────────────────────────
  return (
    <div className="result-page">

      <div className="rg-wrap">
        <header className="rg-page-head">
          <h1 className="rg-page-title">Result generation</h1>
        </header>

        <div className="rg-grid">
          {/* ───────────── MAIN COLUMN ───────────── */}
          <div className="rg-main">
            {/* STEP 1 */}
            <section className={`rg-step ${step1Done ? "is-done" : ""}`}>
              <StepHead
                n={1}
                done={step1Done}
                title="Answer key and scan table"
                hint="Upload the key, then choose the scans to check it against."
              />

              <div className="rg-stack">
                <div className={`rg-field ${errors.keyFile ? "has-error" : ""}`}>
                  <span className="rg-label">
                    Answer key<span className="rg-req">*</span>
                  </span>

                  {keyFile ? (
                    <div className="rg-file">
                      <span className="rg-file-icon">
                        <Icon name="file" />
                      </span>
                      <div className="rg-file-body">
                        <p className="rg-file-name">{keyFile.name}</p>
                        <p className="rg-file-meta">
                          {formatSize(keyFile.size)} · {questionHeaders.length}{" "}
                          questions found
                        </p>
                      </div>
                      <button
                        type="button"
                        className="rg-icon-btn"
                        aria-label="Remove answer key"
                        onClick={clearKeyFile}
                      >
                        <Icon name="close" size={16} />
                      </button>
                    </div>
                  ) : (
                    <label
                      className={`rg-drop ${dragOver ? "is-over" : ""} ${
                        errors.keyFile ? "has-error" : ""
                      }`}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragOver(true);
                      }}
                      onDragLeave={() => setDragOver(false)}
                      onDrop={handleDrop}
                    >
                      <span className="rg-drop-icon">
                        <Icon name="upload" size={20} />
                      </span>
                      <span>
                        <p className="rg-drop-title">
                          {keyLoading
                            ? "Reading file…"
                            : "Drop the file here or browse"}
                        </p>
                        <p className="rg-drop-sub">
                          .csv, .xlsx or .xls, up to {MAX_FILE_MB} MB
                        </p>
                      </span>
                      <input
                        type="file"
                        hidden
                        accept={ALLOWED_EXT.join(",")}
                        onChange={handleKeyFile}
                        disabled={keyLoading}
                      />
                    </label>
                  )}
                  <FieldError message={errors.keyFile} />
                </div>

                <div className="rg-row cols-2">
                  <div className={`rg-field ${errors.tableName ? "has-error" : ""}`}>
                    <label className="rg-label" htmlFor="rg-table">
                      Bubble scan table<span className="rg-req">*</span>
                    </label>
                    <select
                      id="rg-table"
                      className="rg-select"
                      value={tableName}
                      onChange={(e) => {
                        setTableName(e.target.value);
                        setError("tableName", "");
                        loadTableColumns(e.target.value);
                      }}
                      disabled={tablesLoading}
                    >
                      <option value="">
                        {tablesLoading ? "Loading tables…" : "Select a table"}
                      </option>
                      {tables.map((t) => (
                        <option key={t.value} value={t.value}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                    <FieldError message={errors.tableName} />
                    {tablesError && (
                      <p className="rg-error">
                        {tablesError}{" "}
                        <button
                          type="button"
                          className="rg-link-btn"
                          onClick={loadTables}
                        >
                          Retry
                        </button>
                      </p>
                    )}
                  </div>

                  <div className={`rg-field ${errors.selectedKey ? "has-error" : ""}`}>
                    <label className="rg-label" htmlFor="rg-key">
                      Student key<span className="rg-req">*</span>
                    </label>
                    <select
                      id="rg-key"
                      className="rg-select"
                      value={selectedKey}
                      onChange={(e) => {
                        const key = e.target.value;
                        setSelectedKey(key);
                        setExtraHeaders((prev) => prev.filter((h) => h !== key));
                        setError("selectedKey", "");
                      }}
                      disabled={!tableName || columnsLoading}
                    >
                      <option value="">
                        {!tableName
                          ? "Select a table first"
                          : columnsLoading
                            ? "Loading columns…"
                            : "Select a column"}
                      </option>
                      {selectableColumns.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                    <FieldError message={errors.selectedKey} />
                    {columnsError && <p className="rg-error">{columnsError}</p>}
                    {!errors.selectedKey && !columnsError && (
                      <p className="rg-note">
                        The column that identifies each student, such as roll
                        number.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* STEP 2 */}
            <section className={`rg-step ${step2Done ? "is-done" : ""}`}>
              <StepHead
                n={2}
                done={step2Done}
                title="Subjects and marking"
                hint="Give each subject its own range of questions."
              />

              <div className="rg-row cols-3">
                <div className="rg-field">
                  <label className="rg-label" htmlFor="rg-subject">
                    Subject<span className="rg-req">*</span>
                  </label>
                  <input
                    id="rg-subject"
                    className="rg-input"
                    value={subject}
                    placeholder="e.g. Maths"
                    onChange={(e) => setSubject(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleAddSubject()}
                  />
                </div>

                <div className="rg-field">
                  <label className="rg-label" htmlFor="rg-start">
                    First question<span className="rg-req">*</span>
                  </label>
                  <select
                    id="rg-start"
                    className="rg-select"
                    value={startQ}
                    onChange={(e) => {
                      setStartQ(e.target.value);
                      setEndQ("");
                    }}
                    disabled={!keyFile}
                  >
                    <option value="">{keyFile ? "Select" : "Upload key first"}</option>
                    {questionHeaders
                      .filter((q) => !ownerMap.has(getNum(q)))
                      .map((q) => (
                        <option key={q} value={q}>
                          {q}
                        </option>
                      ))}
                  </select>
                </div>

                <div className="rg-field">
                  <label className="rg-label" htmlFor="rg-end">
                    Last question<span className="rg-req">*</span>
                  </label>
                  <select
                    id="rg-end"
                    className="rg-select"
                    value={endQ}
                    onChange={(e) => setEndQ(e.target.value)}
                    disabled={!startQ}
                  >
                    <option value="">Select</option>
                    {questionHeaders
                      .filter(
                        (q) =>
                          startQ &&
                          getNum(q) >= getNum(startQ) &&
                          !ownerMap.has(getNum(q)),
                      )
                      .map((q) => (
                        <option key={q} value={q}>
                          {q}
                        </option>
                      ))}
                  </select>
                </div>
              </div>
              <FieldError message={errors.ranges} />

              <div className="rg-add-row">
                <button
                  type="button"
                  className="rg-btn outline"
                  onClick={handleAddSubject}
                  disabled={submitting}
                >
                  <Icon name="plus" size={16} />
                  Add subject
                </button>
              </div>

              {/* Question map */}
              <div className="rg-map-box">
                <div className="rg-map-top">
                  <strong>Question coverage</strong>
                  {questionHeaders.length > 0 && (
                    <span>
                      {assignedCount} of {questionHeaders.length} assigned
                    </span>
                  )}
                </div>
                {questionHeaders.length === 0 ? (
                  <p className="rg-map-empty">
                    Upload the answer key to see its questions here.
                  </p>
                ) : (
                  <div className="rg-map">
                    {questionHeaders.map((q) => {
                      const n = getNum(q);
                      const owner = ownerMap.get(n);
                      const isPreview = previewSet.has(n) && owner === undefined;
                      return (
                        <span
                          key={q}
                          className={`rg-cell ${isPreview ? "is-preview" : ""}`}
                          title={
                            owner !== undefined
                              ? `${q}: ${questionList[owner].subject}`
                              : q
                          }
                          style={
                            owner !== undefined
                              ? {
                                  background:
                                    SUBJECT_COLORS[owner % SUBJECT_COLORS.length],
                                }
                              : undefined
                          }
                        />
                      );
                    })}
                  </div>
                )}
              </div>

              {questionList.length > 0 && (
                <ul className="rg-subjects">
                  {questionList.map((q, idx) => (
                    <li key={q.id} className="rg-subject">
                      <span
                        className="rg-dot"
                        style={{
                          background: SUBJECT_COLORS[idx % SUBJECT_COLORS.length],
                        }}
                      />
                      <span className="rg-subject-name">{q.subject}</span>
                      <span className="rg-subject-range">
                        {q.startQ} to {q.endQ} ({getNum(q.endQ) - getNum(q.startQ) + 1})
                      </span>
                      <button
                        type="button"
                        className="rg-icon-btn rg-del"
                        aria-label={`Remove ${q.subject}`}
                        onClick={() => handleDeleteSubject(q.id)}
                      >
                        <Icon name="trash" size={16} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              <hr className="rg-divider" />

              <h3 className="rg-subhead">Marking scheme</h3>
              <div className="rg-marks">
                <div className={`rg-field is-pos ${errors.positive ? "has-error" : ""}`}>
                  <label className="rg-label" htmlFor="rg-pos">
                    Marks for a correct answer
                  </label>
                  <input
                    id="rg-pos"
                    type="number"
                    min="0"
                    step="0.25"
                    className="rg-input"
                    value={positive}
                    onChange={(e) => {
                      setPositive(e.target.value);
                      setError("positive", "");
                    }}
                  />
                  <FieldError message={errors.positive} />
                </div>
                <div className={`rg-field is-neg ${errors.negative ? "has-error" : ""}`}>
                  <label className="rg-label" htmlFor="rg-neg">
                    Marks deducted for a wrong answer
                  </label>
                  <input
                    id="rg-neg"
                    type="number"
                    min="0"
                    step="0.25"
                    className="rg-input"
                    value={negative}
                    onChange={(e) => {
                      setNegative(e.target.value);
                      setError("negative", "");
                    }}
                  />
                  <FieldError message={errors.negative} />
                </div>
              </div>

              <div className="rg-switches" style={{ marginTop: 16 }}>
                <label className="rg-switch">
                  <input
                    type="checkbox"
                    checked={percentage}
                    onChange={() => setPercentage(!percentage)}
                  />
                  <span className="rg-switch-track" />
                  Include percentage
                </label>
                <label className="rg-switch">
                  <input
                    type="checkbox"
                    checked={grade}
                    onChange={() => setGrade(!grade)}
                  />
                  <span className="rg-switch-track" />
                  Include grade
                </label>
              </div>
            </section>

            {/* STEP 3 */}
            <section className="rg-step">
              <StepHead
                n={3}
                title="Extra columns"
                hint="Add details from the scan table to each result row."
                optional
              />

              {!tableName ? (
                <p className="rg-empty">Select a scan table to see its columns.</p>
              ) : columnsLoading ? (
                <p className="rg-empty">Loading columns…</p>
              ) : headerOptions.length === 0 ? (
                <p className="rg-empty">
                  {tableColumns.length === 0
                    ? "No columns available."
                    : "The student key is the only column in this table."}
                </p>
              ) : (
                <>
                  <div className="rg-cols-bar">
                    <span>
                      {extraHeaders.length} of {headerOptions.length} selected. The
                      student key is always included.
                    </span>
                    <button
                      type="button"
                      className="rg-link-btn"
                      onClick={toggleAllHeaders}
                    >
                      {allHeadersChecked ? "Clear all" : "Select all"}
                    </button>
                  </div>
                  <div className="rg-chips">
                    {headerOptions.map((h) => (
                      <label key={h} className="rg-chip">
                        <input
                          type="checkbox"
                          checked={extraHeaders.includes(h)}
                          onChange={() => toggleHeader(h)}
                        />
                        <span>{h}</span>
                      </label>
                    ))}
                  </div>
                </>
              )}
            </section>
          </div>

          {/* ───────────── SUMMARY ───────────── */}
          <aside className="rg-side">
            <div className="rg-summary">
              <h2 className="rg-summary-title">Ready to generate?</h2>

              <ul className="rg-checks">
                {checklist.map((c) => (
                  <li key={c.label} className={`rg-check ${c.ok ? "is-ok" : ""}`}>
                    <span className="rg-check-mark">
                      {c.ok && <Icon name="check" size={12} />}
                    </span>
                    <span style={{ minWidth: 0 }}>
                      {c.label}
                      {c.value && <span className="rg-check-val">{c.value}</span>}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="rg-facts">
                <div className="rg-fact">
                  <b>+{positive || 0}</b>
                  <span>Correct</span>
                </div>
                <div className="rg-fact">
                  <b>−{negative || 0}</b>
                  <span>Wrong</span>
                </div>
                <div className="rg-fact">
                  <b>{extraHeaders.length}</b>
                  <span>Extra columns</span>
                </div>
              </div>

              {rangeInProgress && (
                <p className="rg-alert">
                  You have a subject in progress. Click <b>Add subject</b> to save
                  it before generating.
                </p>
              )}

              <button
                type="button"
                className="rg-btn primary block"
                onClick={handleProcess}
                disabled={submitting || keyLoading}
              >
                {submitting && <span className="rg-spin" />}
                {submitting ? "Generating…" : "Generate result"}
              </button>
            </div>
          </aside>
        </div>
      </div>

    </div>
  );
};

export default ResultGenerateUI;