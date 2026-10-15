import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiChevronDown, FiSearch } from "react-icons/fi";
import { STATUS_FILTERS } from "./staticData";
import { getFinalizationList } from "./dataFinalizationApi";
import "./DataFinalization.css";

const PAGE_SIZE = 10;
const DETAIL_PATH = "/app/data-finalization";
const BADGE = {
  Complete: "df-badge df-badge--ok",
  Pending: "df-badge df-badge--warn",
  Review: "df-badge df-badge--review",
};

const pageNumbers = (total, current) => {
  const start = Math.max(1, Math.min(current - 2, total - 4));
  const end = Math.min(total, start + 4);
  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
};

const DataFinalization = () => {
  const navigate = useNavigate();
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All");
  const [page, setPage] = useState(1);

  useEffect(() => {
    let alive = true;
    getFinalizationList()
      .then((data) => alive && setList(data))
      .catch((err) => alive && setError(err?.response?.data?.message || err?.message || "Could not load the list."))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return list.filter((r) => {
      if (status !== "All" && r.status !== status) return false;
      if (!q) return true;
      return [r.testName, r.username, r.email, r.role].some((v) => String(v).toLowerCase().includes(q));
    });
  }, [list, search, status]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, totalPages);
  const first = (current - 1) * PAGE_SIZE;
  const rows = filtered.slice(first, first + PAGE_SIZE);

  const onSearch = (value) => {
    setSearch(value);
    setPage(1);
  };
  const onFilter = (value) => {
    setStatus(value);
    setPage(1);
  };

  return (
    <div className="container-fluid pt-3 pb-4 df-page">
      <div className="df-panel">
        <div className="df-head">
          <h3 className="df-heading">Final Scanned List</h3>
          <span className="df-count">{list.length} scanned sheets</span>
        </div>

        <div className="df-box">
          <div className="df-tools">
            <div className="df-search">
              <FiSearch size={14} aria-hidden="true" />
              <input type="text" aria-label="Search" placeholder="Search test name, username, role" value={search} onChange={(e) => onSearch(e.target.value)} />
            </div>
            <label className="df-filter">
              <span>Filter:</span>
              <select value={status} onChange={(e) => onFilter(e.target.value)} aria-label="Filter by status">
                {STATUS_FILTERS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <FiChevronDown size={14} aria-hidden="true" />
            </label>
          </div>

          <div className="df-table-wrap">
            <table className="df-table">
              <thead>
                <tr>
                  <th>Sr. No.</th>
                  <th>Test Name</th>
                  <th>Username</th>
                  <th>User Email</th>
                  <th>User Role</th>
                  <th>Date &amp; Time</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {(loading || error || rows.length === 0) && (
                  <tr>
                    <td colSpan={8} className="df-empty">
                      {loading ? "Loading..." : error || "No scanned sheets found."}
                    </td>
                  </tr>
                )}
                {rows.map((r, i) => (
                  <tr key={r.id ?? i}>
                    <td>{first + i + 1}</td>
                    <td className="df-strong">{r.testName}</td>
                    <td>{r.username}</td>
                    <td>{r.email}</td>
                    <td>{r.role}</td>
                    <td>{r.date}</td>
                    <td><span className={BADGE[r.status] || BADGE.Pending}>{r.status}</span></td>
                    <td>
                      <button type="button" className="df-btn df-btn--outline df-btn--sm" onClick={() => navigate(`${DETAIL_PATH}/${r.id}`)}>
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="df-foot">
            <span className="df-foot-text">
              {filtered.length === 0 ? "Showing 0 of 0 scanned sheets" : `Showing ${first + 1}-${first + rows.length} of ${filtered.length} scanned sheets`}
            </span>
            <nav className="df-pager" aria-label="Pagination">
              <button type="button" className="df-page-btn df-page-btn--text" disabled={current === 1} onClick={() => setPage(current - 1)}>
                Previous
              </button>
              {pageNumbers(totalPages, current).map((n) => (
                <button key={n} type="button" className={`df-page-btn${n === current ? " is-active" : ""}`} aria-current={n === current ? "page" : undefined} onClick={() => setPage(n)}>
                  {n}
                </button>
              ))}
              <button type="button" className="df-page-btn df-page-btn--text" disabled={current === totalPages} onClick={() => setPage(current + 1)}>
                Next
              </button>
            </nav>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DataFinalization;