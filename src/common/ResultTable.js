import NormalHeader from "components/Headers/NormalHeader";
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardHeader, Container, Row, Table } from "reactstrap";
import ResultReportModal from "common/ResultReportModal";
import Pagination from "common/Pagination";

const PAGE_SIZE = 10;

// Sticky header cells sit above the row buttons (theme buttons are position:relative).
const stickyTh = {
  position: "sticky",
  top: 0,
  zIndex: 3,
  background: "#f6f9fc",
};
// Action column stays visible while scrolling sideways through many columns.
const stickyActionTh = { ...stickyTh, right: 0, zIndex: 4 };
const stickyActionTd = {
  position: "sticky",
  right: 0,
  zIndex: 1,
  background: "#fff",
};


const formatCell = (header, value) => {
  if (value === undefined || value === null) return "-";
  if (/percent|%/i.test(header) && value !== "") {
    const n = Number(String(value).replace(/%/g, "").trim());
    if (Number.isFinite(n)) return n.toFixed(2);
  }
  return value;
};

const qNumber = (h) => {
  const m = /^q(\d+)$/i.exec(String(h).trim());
  return m ? Number(m[1]) : null;
};
const normName = (s) => String(s).toLowerCase().replace(/[\s_]/g, "");


const orderHeaders = (headers, keyColumn) => {
  const key =
    (keyColumn && headers.find((h) => normName(h) === normName(keyColumn))) ||
    headers.find((h) => /roll/i.test(h));

  const rest = headers.filter((h) => h !== key);
  const sortedQ = rest
    .filter((h) => qNumber(h) !== null)
    .sort((a, b) => qNumber(a) - qNumber(b));

  let next = 0;
  const ordered = rest.map((h) => (qNumber(h) !== null ? sortedQ[next++] : h));
  return key ? [key, ...ordered] : ordered;
};

const ResultTable = ({
  tableHeaders = [],
  tableData = [],
  resultBlob,
  keyColumn, // optional: name of the student key column, e.g. "Roll No"
}) => {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selectedRow, setSelectedRow] = useState(null); // row shown in the report card
  const [isFull, setIsFull] = useState(false); // true = table covers the whole screen
  const navigate = useNavigate();

  // Escape leaves full screen (unless the report card is open, which uses Escape itself)
  useEffect(() => {
    if (!isFull || selectedRow) return undefined;
    const onKey = (e) => e.key === "Escape" && setIsFull(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isFull, selectedRow]);

  // 1. Clean Headers
  const cleanHeaders = orderHeaders(
    tableHeaders.map((h) =>
      h?.toString().replace(/"/g, "").replace(/\r/g, "").trim(),
    ),
    keyColumn,
  );

  // 2. Clean Data
  const cleanData = tableData.map((row) => {
    const newRow = {};

    Object.entries(row).forEach(([key, value]) => {
      const cleanKey = key
        ?.toString()
        .replace(/"/g, "")
        .replace(/\r/g, "")
        .trim();

      let cleanValue = value;
      if (typeof cleanValue === "string") {
        cleanValue = cleanValue.replace(/"/g, "").replace(/\r/g, "").trim();
      }

      newRow[cleanKey] = cleanValue;
    });

    return newRow;
  });

  // 3. Handle Empty Case
  if (!cleanHeaders.length || !cleanData.length) {
    return (
      <div className="text-center mt-5 text-danger fw-semibold">
        No Data Props Passed
      </div>
    );
  }

  // 4. Filter Logic
  const filteredData = cleanData.filter((row) =>
    cleanHeaders.some((header) => {
      const val = row[header];
      return (
        val !== undefined &&
        val !== null &&
        val.toString().toLowerCase().includes(search.toLowerCase())
      );
    }),
  );

  // 4b. Pagination
  const totalPages = Math.max(1, Math.ceil(filteredData.length / PAGE_SIZE));
  const pageData = filteredData.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE,
  );
  const showingFrom = filteredData.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const showingTo = Math.min(page * PAGE_SIZE, filteredData.length);

  // 5. Download (prefers the original file, escapes CSV values)
  const handleDownload = () => {
    if (!cleanData.length) return;

    const save = (blob, name) => {
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", name);
      link.click();
      window.URL.revokeObjectURL(url);
    };

    // Original file from the API (csv or xlsx)
    if (resultBlob instanceof Blob) {
      save(
        resultBlob,
        resultBlob.type.includes("spreadsheetml") ? "result.xlsx" : "result.csv",
      );
      return;
    }

    // Fallback: rebuild CSV with proper escaping
    const esc = (v) => {
      const s = v == null ? "" : String(v);
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const csvContent = [
      cleanHeaders.map(esc).join(","),
      ...cleanData.map((row) => cleanHeaders.map((h) => esc(row[h])).join(",")),
    ].join("\n");

    save(new Blob([csvContent], { type: "text/csv" }), "result.csv");
  };

  const handleOkay = () => {
    navigate("/app/result-generation", { replace: true });
  };

  return (
    <div className="main-content">
      <NormalHeader />

      <Container className="mt--7" fluid>
        <Row>
          <div className="col-12">
            <Card
              className="shadow"
              style={
                isFull
                  ? {
                      position: "fixed",
                      inset: 0,
                      zIndex: 1500,
                      margin: 0,
                      borderRadius: 0,
                      overflow: "auto",
                    }
                  : undefined
              }
            >
              {/* Header */}
              <CardHeader className="border-0">
                <div
                  className="d-flex flex-wrap justify-content-between align-items-center"
                  style={{ gap: 8 }}
                >
                  <div className="d-flex align-items-center" style={{ gap: 12 }}>
                    <h3 className="mb-0">Data Table </h3>
                  </div>

                  {/* Search */}
                  <div style={{ width: "250px", maxWidth: "100%" }}>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="Search anything..."
                      value={search}
                      onChange={(e) => {
                        setSearch(e.target.value);
                        setPage(1); // back to first page on search
                      }}
                    />
                  </div>
                </div>
              </CardHeader>

              {/* Table */}
              <div
                style={{
                  maxHeight: isFull
                    ? "calc(100vh - 235px)"
                    : "max(320px, calc(100vh - 330px))",
                  overflow: "auto",
                }}
              >
                <Table className="align-items-center table-flush mb-0">
                  {/* Table Head */}
                  <thead className="thead-light">
                    <tr>
                      {cleanHeaders.map((header, index) => (
                        <th key={index} className="text-nowrap" style={stickyTh}>
                          {header}
                        </th>
                      ))}
                      <th className="text-nowrap" style={stickyActionTh}>
                        Action
                      </th>
                    </tr>
                  </thead>

                  {/* Table Body */}
                  <tbody>
                    {pageData.map((row, rowIndex) => (
                      <tr key={rowIndex}>
                        {cleanHeaders.map((header, colIndex) => (
                          <td key={colIndex} className="text-nowrap">
                            {formatCell(header, row[header])}
                          </td>
                        ))}
                        <td style={stickyActionTd}>
                          <button
                            type="button"
                            className="btn btn-sm btn-primary text-nowrap"
                            onClick={() => setSelectedRow(row)}
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </div>

              {/* Footer: record count + shared Pagination */}
              <div className="px-4 py-2 text-muted small border-top">
                <div
                  className="d-flex flex-wrap justify-content-between align-items-center"
                  style={{ gap: 8 }}
                >
                  <span>
                    Showing {showingFrom} to {showingTo} of {filteredData.length}{" "}
                    records
                    {filteredData.length !== cleanData.length &&
                      ` (filtered from ${cleanData.length})`}
                  </span>

                  <Pagination
                    currentPage={page}
                    totalPages={totalPages}
                    onPageChange={setPage}
                    className="my-0"
                  />
                </div>
              </div>

              {/* Actions */}
              <div className="px-3 px-md-4 py-3 d-flex flex-wrap justify-content-between gap-2">
                <button className="btn btn-primary px-4" onClick={handleOkay}>
                  Back
                </button>

                <button
                  className="btn btn-success px-4"
                  onClick={handleDownload}
                >
                  Download
                </button>
              </div>
            </Card>
          </div>
        </Row>
      </Container>

      <ResultReportModal
        row={selectedRow}
        headers={cleanHeaders}
        onClose={() => setSelectedRow(null)}
      />
    </div>
  );
};

export default ResultTable;