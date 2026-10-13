import React from "react";
import { FiEye, FiTrash2 } from "react-icons/fi";
import { timeAgo } from "../timeAgo";
import { A4, C } from "../builderStyles";

const iconBtn = (color) => ({
  width: 32,
  height: 32,
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  borderRadius: 6,
  border: `1px solid ${color === C.danger ? "#f5c2c7" : C.border}`,
  backgroundColor: "#fff",
  color,
  cursor: "pointer",
  padding: 0,
});

/** Small A4 thumbnail. Shows the real image when the API sends `thumbnail`. */
const Thumb = ({ src, name }) => (
  <div
    style={{
      width: 40,
      aspectRatio: A4,
      flexShrink: 0,
      backgroundColor: "#fff",
      border: `1px solid ${C.border}`,
      borderRadius: 3,
      overflow: "hidden",
      padding: src ? 0 : 4,
    }}
  >
    {src ? (
      <img src={src} alt={`${name} thumbnail`} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
    ) : (
      <>
        <div style={{ height: 3, width: "70%", backgroundColor: "#cbd5e1", margin: "0 auto 3px" }} />
        <div style={{ height: 14, backgroundColor: "#e2e8f0", marginBottom: 3 }} />
        <div style={{ height: 14, backgroundColor: "#e2e8f0" }} />
      </>
    )}
  </div>
);

/** One row of the Template List: thumbnail, name, "Created by ... Last updated ...", and actions. */
const TemplateListRow = ({ item, onView, onEdit, onDelete }) => (
  <div
    style={{
      display: "flex",
      alignItems: "center",
      flexWrap: "wrap",
      gap: 12,
      padding: "10px 14px",
      backgroundColor: C.surface,
      border: "1px solid #eef2f7",
      borderRadius: 8,
    }}
  >
    <Thumb src={item.thumbnail} name={item.name} />

    <div style={{ flex: "1 1 200px", minWidth: 0 }}>
      <div title={item.name} style={{ fontSize: 14, fontWeight: 600, color: C.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
        {item.name}
      </div>
      <div style={{ fontSize: 11, color: C.muted, marginTop: 2 }}>
        Created by {item.createdBy || "Admin"} &nbsp;&bull;&nbsp; Last updated {timeAgo(item.updatedAt)}
      </div>
    </div>

    <div style={{ display: "flex", alignItems: "center", gap: 8, marginLeft: "auto" }}>
      <button type="button" aria-label={`View ${item.name}`} title="View" style={iconBtn(C.muted)} onClick={onView}>
        <FiEye size={15} />
      </button>
      <button
        type="button"
        aria-label={`Edit ${item.name}`}
        onClick={onEdit}
        style={{ height: 32, padding: "0 14px", borderRadius: 6, border: `1px solid ${C.primary}`, backgroundColor: "#fff", color: C.primary, fontSize: 12, fontWeight: 600, cursor: "pointer" }}
      >
        Edit
      </button>
      <button type="button" aria-label={`Delete ${item.name}`} title="Delete" style={iconBtn(C.danger)} onClick={onDelete}>
        <FiTrash2 size={15} />
      </button>
    </div>
  </div>
);

export default TemplateListRow;