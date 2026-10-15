import React from "react";
import { FiTrash2 } from "react-icons/fi";
import ModalShell from "features/PreDesign/components/ModalShell"; // your shared modal (focus trap, Esc, scroll lock)
import { C, S } from "../builderStyles";

/** "Confirm Delete" dialog from the Figma. Used by the list and the detail page. */
const ConfirmDeleteDesignModal = ({ item, deleting, onCancel, onConfirm }) => {
  if (!item) return null;

  return (
    <ModalShell label="Confirm delete" maxWidth={400} onClose={onCancel} closeOnEscape={!deleting} closeOnBackdrop={!deleting}>
      <div style={{ padding: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, paddingBottom: 12, borderBottom: `1px solid ${C.border}` }}>
          <span style={{ width: 28, height: 28, borderRadius: "50%", backgroundColor: "#fdecee", color: C.danger, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
            <FiTrash2 size={14} />
          </span>
          <span style={{ fontSize: 15, fontWeight: 700, color: C.text }}>Confirm Delete</span>
        </div>

        <div style={{ padding: "14px 0 18px" }}>
          <div style={{ fontSize: 13, color: C.text }}>Are you sure you want to delete this item?</div>
          <div title={item.name} style={{ fontSize: 12, fontWeight: 600, color: C.text, margin: "8px 0", padding: "6px 10px", backgroundColor: C.surface, borderRadius: 6, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {item.name}
          </div>
          <div style={{ fontSize: 11, color: C.muted }}>This action cannot be undone.</div>
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
          <button type="button" onClick={onCancel} disabled={deleting} style={{ ...S.btnGhost, padding: "6px 16px", fontSize: 12 }}>
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={deleting}
            style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "6px 16px", fontSize: 12, fontWeight: 600, color: "#fff", backgroundColor: C.danger, border: "none", borderRadius: 6, opacity: deleting ? 0.7 : 1, cursor: deleting ? "wait" : "pointer" }}
          >
            <FiTrash2 size={13} /> {deleting ? "Deleting..." : "Delete"}
          </button>
        </div>
      </div>
    </ModalShell>
  );
};

export default ConfirmDeleteDesignModal;