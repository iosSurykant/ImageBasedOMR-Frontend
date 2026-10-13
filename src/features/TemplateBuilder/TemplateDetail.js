import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { FiArrowLeft, FiEdit2, FiTrash2 } from "react-icons/fi";
import { toast } from "react-toastify";
import { getTemplateLayout, deleteCustomDesign } from "./templateApi";
import BuilderCanvas from "./components/BuilderCanvas";
import ConfirmDeleteDesignModal from "./components/ConfirmDeleteDesignModal";
import { C, S, FONT } from "./builderStyles";

/**
 * Custom-Design > Template Detail     URL: /app/custom-design/view/:id
 * Read-only view of every page of the template, with Edit and Delete.
 */
const TemplateDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [layout, setLayout] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setLayout(await getTemplateLayout(id));
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Could not load the template.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const goBack = () => navigate("/app/custom-design");

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await deleteCustomDesign(id);
      toast.success("Template deleted successfully");
      goBack();
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || "Failed to delete template");
      setDeleting(false);
    }
  };

  const renderBody = () => {
    if (loading) {
      return (
        <div className="text-center py-5" role="status">
          <div className="spinner-border text-primary" />
          <span className="sr-only">Loading template...</span>
        </div>
      );
    }
    if (error) {
      return (
        <div role="alert" className="text-center py-5">
          <div style={{ fontSize: 16, fontWeight: 700, color: C.text }}>Couldn't load the template</div>
          <div style={{ fontSize: 13, color: C.muted, margin: "6px 0 16px" }}>{error}</div>
          <button type="button" style={{ ...S.btnPrimary, marginRight: 8 }} onClick={load}>Try again</button>
          <button type="button" style={S.btnGhost} onClick={goBack}>Back to Templates</button>
        </div>
      );
    }
    return (
      <div style={{ backgroundColor: "#eef1f8", borderRadius: 10, padding: 16 }}>
        {layout.pages.map((page, i) => (
          <div key={page.id} style={{ marginBottom: i < layout.pages.length - 1 ? 20 : 0 }}>
            {layout.pages.length > 1 && (
              <div style={{ fontSize: 11, color: C.muted, textAlign: "center", marginBottom: 6 }}>
                Page {i + 1} of {layout.pages.length}
              </div>
            )}
            <BuilderCanvas readOnly page={page} zoom={1} />
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="container-fluid pt-3 pb-4" style={{ fontFamily: FONT }}>
      <div className="mb-3">
        <h2 style={{ fontSize: 20, fontWeight: 700, color: C.text, margin: "2px 0 0" }}>Template Detail</h2>
      </div>

      <div style={S.panel}>
        <div className="d-flex flex-wrap align-items-center justify-content-between mb-3" style={{ gap: 10 }}>
          <button
            type="button"
            onClick={goBack}
            style={{ background: "none", border: "none", padding: 0, color: C.muted, fontSize: 13, fontWeight: 500, display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer" }}
          >
            <FiArrowLeft size={15} /> Back to Templates
          </button>

          {layout && (
            <div className="d-flex align-items-center" style={{ gap: 8 }}>
              <span className="d-none d-sm-inline" style={{ fontSize: 13, fontWeight: 600, color: C.text, marginRight: 6 }}>{layout.name}</span>
              <button
                type="button"
                onClick={() => navigate(`/app/custom-design/edit/${id}`)}
                style={{ ...S.btnGhost, display: "inline-flex", alignItems: "center", gap: 6, color: C.primary, borderColor: C.primary, padding: "5px 14px", fontSize: 12 }}
              >
                <FiEdit2 size={13} /> Edit
              </button>
              <button
                type="button"
                aria-label="Delete template"
                title="Delete"
                onClick={() => setDeleteOpen(true)}
                style={{ width: 32, height: 32, display: "inline-flex", alignItems: "center", justifyContent: "center", borderRadius: 6, border: "1px solid #f5c2c7", backgroundColor: "#fff", color: C.danger, cursor: "pointer", padding: 0 }}
              >
                <FiTrash2 size={15} />
              </button>
            </div>
          )}
        </div>

        {renderBody()}
      </div>

      {deleteOpen && layout && (
        <ConfirmDeleteDesignModal
          item={{ id, name: layout.name }}
          deleting={deleting}
          onCancel={() => setDeleteOpen(false)}
          onConfirm={confirmDelete}
        />
      )}
    </div>
  );
};

export default TemplateDetail;