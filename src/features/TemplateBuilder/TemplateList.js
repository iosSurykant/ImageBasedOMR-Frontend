import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaSearch } from "react-icons/fa";
import { toast } from "react-toastify";
import Pagination from "common/Pagination";
import { getCustomDesignList, deleteCustomDesign } from "./templateApi";
import TemplateListRow from "./components/TemplateListRow";
import ConfirmDeleteDesignModal from "./components/ConfirmDeleteDesignModal";
import { ListSkeleton, EmptyList, NoResults, ListError } from "./components/ListStates";
import { C, S, FONT } from "./builderStyles";

const RANGE = 6;

/**
 * Custom-Design > Template List     URL: /app/custom-design
 * First screen of Custom-Design. "Create Template" opens the builder,
 * the eye opens Template Detail, Edit opens the builder, the bin asks to confirm.
 */
const TemplateList = () => {
  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const [applied, setApplied] = useState(""); // debounced copy that is sent to the API
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ record: [], count: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const requestId = useRef(0); // ignore responses from outdated requests
  const totalPages = Math.max(1, Math.ceil(data.count / RANGE));

  // debounce typing, then go back to page 1
  useEffect(() => {
    const t = setTimeout(() => {
      setApplied(search.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    requestId.current += 1;
    const id = requestId.current;
    setLoading(true);
    setError("");
    try {
      const res = await getCustomDesignList({ search: applied, page, range: RANGE });
      if (id === requestId.current) setData(res);
    } catch (err) {
      if (id === requestId.current) setError(err?.response?.data?.message || err?.message || "Something went wrong.");
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [applied, page]);

  useEffect(() => {
    load();
  }, [load]);

  // nothing updates after leaving the page
  useEffect(
    () => () => {
      requestId.current += 1;
    },
    []
  );

  const goCreate = () => navigate("/app/custom-design/create");
  const goView = (item) => navigate(`/app/custom-design/view/${item.id}`);
  const goEdit = (item) => navigate(`/app/custom-design/edit/${item.id}`);

  const confirmDelete = async () => {
  if (!deleteTarget) return;
  setDeleting(true);
  try {
    await deleteCustomDesign(deleteTarget.id);
    toast.success("Template deleted successfully");
    setDeleteTarget(null);
    // deleted the last row of a page: go to the previous page, otherwise reload this one
    if (data.record.length === 1 && page > 1) setPage(page - 1);
    else await load();
  } catch (err) {
    toast.error(err?.response?.data?.message || err?.message || "Failed to delete template");
  } finally {
    setDeleting(false);
  }
};
  

  const hasRows = data.record.length > 0;

  const renderContent = () => {
    if (loading && !hasRows) return <ListSkeleton count={RANGE} />;
    if (error && !hasRows) return <ListError message={error} onRetry={load} />;
    if (!hasRows) {
      return applied ? <NoResults onClear={() => setSearch("")} /> : <EmptyList onCreate={goCreate} />;
    }
    // previous rows stay on screen (dimmed) while a new page loads
    return (
      <div
        aria-busy={loading}
        style={{ display: "flex", flexDirection: "column", gap: 10, opacity: loading ? 0.55 : 1, pointerEvents: loading ? "none" : "auto", transition: "opacity .15s ease" }}
      >
        {data.record.map((item) => (
          <TemplateListRow
            key={item.id}
            item={item}
            onView={() => goView(item)}
            onEdit={() => goEdit(item)}
            onDelete={() => setDeleteTarget(item)}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="container-fluid pt-3 pb-4" style={{ fontFamily: FONT }}>
      <div style={S.panel}>
        <div className="d-flex flex-wrap align-items-center justify-content-between mb-3" style={{ gap: 12 }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, color: C.text, margin: 0 }}>All Templates</h3>

          <div className="d-flex align-items-center flex-wrap" style={{ gap: 10 }}>
            <div style={{ position: "relative", width: 230, maxWidth: "100%" }}>
              <FaSearch style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#a0aec0", fontSize: 13 }} />
              <input
                type="text"
                aria-label="Search template"
                placeholder="Search Template"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ ...S.input, paddingLeft: 34, height: 38 }}
              />
            </div>
            <button type="button" style={S.btnPrimary} onClick={goCreate}>
              Create Template
            </button>
          </div>
        </div>

        {renderContent()}

        {hasRows && totalPages > 1 && <Pagination totalPages={totalPages} currentPage={page} onPageChange={setPage} />}
      </div>

  {deleteTarget && (
  <ConfirmDeleteDesignModal
    item={deleteTarget}
    deleting={deleting}
    onCancel={() => setDeleteTarget(null)}
    onConfirm={confirmDelete}
  />
)}
    </div>
  );
};

export default TemplateList;