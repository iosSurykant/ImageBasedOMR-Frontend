import React, { useEffect, useState } from "react";
import { FiTrash2, FiX, FiFileText, FiDownload } from "react-icons/fi";
import { toast } from "react-toastify";
import Swal from "sweetalert2";
import { get } from "helper/api_helper";
import { getUrls } from "helper/url_helper";
import { deleteDBRecords } from "helper/ResultGenerationHelper";
import { fetchAllUsers } from "helper/userManagment_helper";

const getDBRecords = async (fileName = "") => {
  const urls = await getUrls();
  return get(`${urls.GET_DB_DATA}?fileName=${encodeURIComponent(fileName)}`);
};

const COLUMNS = [
  { key: "folderName", label: "Test Name" },
  // { key: "templateId", label: "Template ID" },
  // { key: "fileName", label: "File Name" },
  { key: "dateTime", label: "Date & Time" },
  // { key: "userId", label: "User ID" },
  { key: "username", label: "Username", adminOnly: true },
  { key: "useremail", label: "User Email", adminOnly: true },
  { key: "userrole", label: "User Role", adminOnly: true },
];

const BLUE = "#2f54eb", RED = "#e5484d", INK = "#1a1d29", MUTED = "#8a8f9c", LINE = "#eef0f5";

const CSS = `
  .sl-cards { display: none; }
  @media (max-width: 991px) {
    .sl-table { display: none !important; }
    .sl-cards { display: flex; flex-direction: column; gap: 12px; padding: 4px 12px 16px; }
  }
  .sl-view:hover { background: ${BLUE} !important; color: #fff !important; }
`;

const th = { background: "#f1f4fd", color: INK, fontSize: 14, fontWeight: 600, textTransform: "none", letterSpacing: 0, border: "none", padding: "14px 10px", whiteSpace: "nowrap" };
const td = { color: INK, fontSize: 13, padding: "16px 10px", borderBottom: `1px solid ${LINE}`, verticalAlign: "middle" };
const ellipsis = (w) => ({ maxWidth: w, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" });
const cellStyle = { folderName: { fontWeight: 700 }, dateTime: { color: MUTED, maxWidth: 140 }, fileName: ellipsis(240), useremail: ellipsis(200) };
const sticky = { position: "sticky", right: 0, background: "#fff", textAlign: "center", whiteSpace: "nowrap" };

// "Tem_1052_$32484$_Folder_Name_29-09-2026-15:19:07" -> parts
const parseName = (n = "") => {
  const m = String(n).match(/^Tem_(.+?)_\$(.+?)\$_(.*)_(\d{2}-\d{2}-\d{4}-\d{2}:\d{2}:\d{2})$/);
  return m ? { userId: m[1], templateId: m[2], folderName: m[3], dateTime: m[4] } : {};
};

// "29-09-2026-15:19:07" -> "29 Sep 2026, 03:19 PM"
const fmtDate = (v) => {
  const m = /^(\d\d)-(\d\d)-(\d{4})-(\d\d):(\d\d)/.exec(v || "");
  if (!m) return v || "-";
  return new Date(m[3], m[2] - 1, m[1], m[4], m[5])
    .toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: true })
    .replace(/am|pm/, (s) => s.toUpperCase());
};

const userKey = (u) => String(u?.empId ?? u?.EmpId ?? u?.id ?? "");

const pill = (v) => {
  const s = String(v).toLowerCase();
  if (/(complete|success|done|pass|scanned|ok)/.test(s)) return ["#e3f6ea", "#1f8f4e"];
  if (/(pending|process|wait|review)/.test(s)) return ["#fff1cc", "#b7791f"];
  if (/(fail|error|reject|invalid)/.test(s)) return ["#fdecee", RED];
  return ["#eef1f6", MUTED];
};

const Actions = ({ onView, onDelete }) => (
  <span style={{ whiteSpace: "nowrap" }}>
    <button type="button" className="sl-view" onClick={onView}
      style={{ background: "#fff", border: `1px solid ${BLUE}`, color: BLUE, borderRadius: 5, fontSize: 14, fontWeight: 500, padding: "3px 16px", cursor: "pointer" }}>
      View
    </button>
    <button type="button" aria-label="Delete" onClick={onDelete}
      style={{ background: "none", border: "none", color: RED, marginLeft: 6, cursor: "pointer", padding: 4 }}>
      <FiTrash2 size={18} />
    </button>
  </span>
);

const cell = (key, v) => {
  if (v === null || v === undefined || v === "") return "-";
  if (/status/i.test(key)) {
    const [bg, fg] = pill(v);
    return <span style={{ background: bg, color: fg, borderRadius: 4, padding: "3px 10px", fontSize: 12, fontWeight: 600 }}>{String(v)}</span>;
  }
  return typeof v === "object" ? JSON.stringify(v) : String(v);
};

export default function ScannedList() {
  const [scaned, setScaned] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [openRow, setOpenRow] = useState(null); // row open in the dialog (null = closed)
  const [rows, setRows] = useState([]); // rows of the opened table
  const [recordLoading, setRecordLoading] = useState(false);

  const userData = JSON.parse(localStorage.getItem("userData") || "{}");
  const empId = userData?.empid;
  const referenceId = userData?.referenceId ?? "";
  const isAdmin = userData?.role === "admin";
  const cols = COLUMNS.filter((c) => isAdmin || !c.adminOnly);

  // all users, page by page (7 per page). A failure just leaves the user columns as "-"
  const fetchUsers = async () => {
    const all = [], seen = new Set();
    try {
      for (let page = 1; page <= 30; page++) {
        const res = await fetchAllUsers(page, "", "", "", referenceId);
        const list = res?.result || res?.data?.result || (Array.isArray(res?.data) ? res.data : []);
        if (!Array.isArray(list) || !list.length) break;
        const fresh = list.filter((u) => userKey(u) && !seen.has(userKey(u)));
        fresh.forEach((u) => { seen.add(userKey(u)); all.push(u); });
        if (list.length < 7 || !fresh.length) break;
      }
    } catch (e) {
      console.error("Could not load users:", e);
    }
    setUsers(all);
    return all;
  };

  const fetchRecords = async (usersData = users) => {
    try {
      setLoading(true);
      const result = (await getDBRecords(""))?.queryResult || [];

      const userMap = {};
      usersData.forEach((u) => (userMap[userKey(u)] = u));
      if (empId && !userMap[String(empId)])
        userMap[String(empId)] = { empName: userData?.empName ?? userData?.name ?? userData?.userName, empEmail: userData?.empEmail ?? userData?.email, role: userData?.role };

      const list = result.map((item) => {
        const fileName = item.fileName || item.TABLE_NAME || "";
        const p = parseName(fileName);
        const userId = String(item.userId || p.userId || "-").replace(/^Tem_/i, "").trim();
        const u = userMap[userId] || {};
        return {
          fileName: fileName || "-",
          folderName: item.folderName ?? p.folderName ?? "-",
          templateId: String(item.templateId ?? p.templateId ?? "-"),
          dateTime: fmtDate(item.dateTime ?? item.date ?? p.dateTime),
          userId,
          username: u.empName ?? u.name ?? "-",
          useremail: u.empEmail ?? u.email ?? "-",
          userrole: u.role ?? "-",
        };
      });
      // admin sees all, others only their own scans
      setScaned(isAdmin ? list : list.filter((r) => r.userId === String(empId)));
    } catch (e) {
      console.error(e);
      toast.error("Could not load the records");
      setScaned([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    (async () => fetchRecords(isAdmin ? await fetchUsers() : []))();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Escape closes the dialog
  useEffect(() => {
    if (!openRow) return undefined;
    const onKey = (e) => e.key === "Escape" && setOpenRow(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openRow]);

  const handleOpen = async (row) => {
    setOpenRow(row);
    setRows([]);
    setRecordLoading(true);
    try {
      setRows((await getDBRecords(row.fileName))?.queryResult || []);
    } catch (e) {
      console.error(e);
      toast.error("Could not open this record");
      setOpenRow(null);
    } finally {
      setRecordLoading(false);
    }
  };

  const handleDelete = async (row) => {
    const r = await Swal.fire({ title: "Are you sure?", text: "This action cannot be undone", icon: "warning", showCancelButton: true, confirmButtonText: "Yes, delete it!", cancelButtonText: "No, Keep it" });
    if (!r.isConfirmed) return;
    try {
      await deleteDBRecords(row.fileName);
      await fetchRecords();
      Swal.fire("Deleted!", "Record deleted successfully.", "success");
    } catch (e) {
      console.error(e);
      Swal.fire("Error!", "Failed to delete record.", "error");
    }
  };

  const downloadCsv = () => {
    if (!rows.length) return toast.error("No data available to download");
    const head = Object.keys(rows[0]);
    const csv = [head.join(","), ...rows.map((r) => head.map((f) => `"${r[f] ?? ""}"`).join(","))].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = "Table_Data_Csv.csv";
    a.click();
  };

  const recordCols = rows[0] ? Object.keys(rows[0]) : [];

  return (
    <div>
      <style>{CSS}</style>
      {/* <div> */}
        <div className="row">
          <div className="col">
            <div className="card shadow-sm" style={{ borderRadius: 8, border: `1px solid ${LINE}` }}>
              <div className="d-flex justify-content-between align-items-center" style={{ padding: "20px 16px 14px" }}>
                <h3 className="mb-0" style={{ fontSize: 20, fontWeight: 600, color: INK }}>Scanned List</h3>
              </div>

              {loading ? (
                <div className="text-center py-5" style={{ color: MUTED, fontSize: 16 }}>Loading...</div>
              ) : !scaned.length ? (
                <div className="text-center py-5 text-muted" style={{ fontSize: 16 }}>No Records Found</div>
              ) : (
                <>
                  {/* Desktop table */}
                  <div className="sl-table" style={{ maxHeight: "70vh", overflow: "auto", padding: "0 16px 16px" }}>
                    <table style={{ width: "100%", borderCollapse: "separate", borderSpacing: 0 }}>
                      <thead style={{ position: "sticky", top: 0, zIndex: 10 }}>
                        <tr>
                          <th style={{ ...th, borderRadius: "5px 0 0 5px" }}>Sr. No.</th>
                          {cols.map((c) => <th key={c.key} style={th}>{c.label}</th>)}
                          <th style={{ ...th, ...sticky, background: th.background, borderRadius: "0 5px 5px 0" }}>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {scaned.map((r, i) => (
                          <tr key={r.fileName || i}>
                            <td style={td}>{i + 1}</td>
                            {cols.map((c) => <td key={c.key} style={{ ...td, ...cellStyle[c.key] }} title={r[c.key]}>{r[c.key]}</td>)}
                            <td style={{ ...td, ...sticky }}><Actions onView={() => handleOpen(r)} onDelete={() => handleDelete(r)} /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Tablet / mobile cards */}
                  <div className="sl-cards">
                    {scaned.map((r, i) => (
                      <div key={r.fileName || i} style={{ border: `1px solid ${LINE}`, borderRadius: 8, padding: 14 }}>
                        <div className="d-flex justify-content-between align-items-start" style={{ gap: 8 }}>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontSize: 16, fontWeight: 600, color: INK, wordBreak: "break-all" }}><FiFileText color={BLUE} /> {r.fileName}</div>
                            <div style={{ fontSize: 13, color: MUTED }}>Sr. No {i + 1} | Folder: {r.folderName}</div>
                          </div>
                          <Actions onView={() => handleOpen(r)} onDelete={() => handleDelete(r)} />
                        </div>

                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 12, padding: 12, borderRadius: 6, background: "#f8f9fc" }}>
                          {[["Template ID", r.templateId], ["Date & Time", r.dateTime], ["User ID", r.userId], ...(isAdmin ? [["User Role", r.userrole]] : [])].map(([l, v]) => (
                            <div key={l}>
                              <div style={{ fontSize: 12, color: MUTED }}>{l}</div>
                              <div style={{ fontSize: 15, fontWeight: 600, color: INK }}>{v}</div>
                            </div>
                          ))}
                        </div>

                        {isAdmin && (
                          <div style={{ marginTop: 8, padding: 12, borderRadius: 6, background: "#f8f9fc" }}>
                            <div style={{ fontSize: 15, fontWeight: 600, color: INK }}>{r.username}</div>
                            <div style={{ fontSize: 13, color: MUTED, wordBreak: "break-all" }}>{r.useremail}</div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      {/* </div> */}

      {/* View dialog */}
      {openRow && (
        <>
          <div className="modal-backdrop fade show" onClick={() => setOpenRow(null)} />
          <div className="modal fade show" style={{ display: "block" }} role="dialog" aria-modal="true" onClick={() => setOpenRow(null)}>
            <div className="modal-dialog modal-dialog-centered modal-dialog-scrollable" style={{ maxWidth: 900, width: "calc(100% - 32px)" }} onClick={(e) => e.stopPropagation()}>
              <div className="modal-content border-0 shadow-lg" style={{ borderRadius: 14 }}>
                <div className="d-flex align-items-center justify-content-between" style={{ padding: "18px 22px", borderBottom: `1px solid ${LINE}` }}>
                  <div className="d-flex align-items-center" style={{ gap: 14, minWidth: 0 }}>
                    <span style={{ width: 42, height: 42, borderRadius: 10, background: "#e8eeff", color: BLUE, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
                      <FiFileText size={20} />
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <h4 className="mb-0" style={{ fontSize: 22, fontWeight: 700, color: INK }}>Scanned List</h4>
                      <div style={{ fontSize: 14, color: MUTED, ...ellipsis("100%") }}>Folder Name : {openRow.folderName}</div>
                    </div>
                  </div>
                  <div className="d-flex" style={{ gap: 8 }}>
                    <button type="button" aria-label="Download CSV" title="Download CSV" onClick={downloadCsv} disabled={recordLoading || !rows.length}
                      style={{ width: 36, height: 36, border: `1px solid ${LINE}`, borderRadius: 8, background: "#fff", color: MUTED, cursor: "pointer" }}>
                      <FiDownload size={17} />
                    </button>
                    <button type="button" aria-label="Close" onClick={() => setOpenRow(null)}
                      style={{ width: 36, height: 36, border: "none", borderRadius: 8, background: "#f1f4f9", color: INK, cursor: "pointer" }}>
                      <FiX size={18} />
                    </button>
                  </div>
                </div>

                <div className="modal-body" style={{ padding: 18 }}>
                  {recordLoading ? (
                    <div className="text-center py-5" style={{ color: MUTED, fontSize: 16 }}>Loading...</div>
                  ) : !rows.length ? (
                    <div className="text-center py-5 text-muted" style={{ fontSize: 16 }}>No Data Found</div>
                  ) : (
                    <div style={{ maxHeight: "60vh", overflow: "auto" }}>
                      <table style={{ width: "100%", borderCollapse: "separate", borderSpacing: 0 }}>
                        <thead style={{ position: "sticky", top: 0, zIndex: 5 }}>
                          <tr>{recordCols.map((k) => <th key={k} style={th}>{k}</th>)}</tr>
                        </thead>
                        <tbody>
                          {rows.map((r, i) => (
                            <tr key={i}>
                              {recordCols.map((k) => (
                                <td key={k} style={{ ...td, whiteSpace: "nowrap", ...(/^user ?name$/i.test(k) && { fontWeight: 700 }), ...(/(time|date)/i.test(k) && { color: MUTED }) }}>
                                  {cell(k, r[k])}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}