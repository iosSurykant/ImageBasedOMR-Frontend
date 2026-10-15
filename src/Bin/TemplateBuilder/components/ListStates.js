import React from "react";
import { FiInbox, FiSearch, FiAlertTriangle } from "react-icons/fi";
import { C, S } from "../builderStyles";

const shimmerCss = `
  @keyframes cdShimmer { 0% { background-position: -400px 0; } 100% { background-position: 400px 0; } }
  .cd-sk { background: linear-gradient(90deg, #eef1f6 25%, #f6f8fb 50%, #eef1f6 75%); background-size: 800px 100%; animation: cdShimmer 1.3s infinite linear; border-radius: 6px; }
  @media (prefers-reduced-motion: reduce) { .cd-sk { animation: none; } }
`;

/** Loading: rows shaped like the real rows. */
export const ListSkeleton = ({ count = 5 }) => (
  <div role="status" aria-live="polite" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
    <style>{shimmerCss}</style>
    {Array.from({ length: count }, (_, i) => (
      <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 14px", backgroundColor: C.surface, borderRadius: 8 }}>
        <div className="cd-sk" style={{ width: 40, height: 56, flexShrink: 0 }} />
        <div style={{ flex: 1 }}>
          <div className="cd-sk" style={{ height: 14, width: "45%" }} />
          <div className="cd-sk" style={{ height: 10, width: "30%", marginTop: 8 }} />
        </div>
        <div className="cd-sk d-none d-sm-block" style={{ height: 32, width: 110 }} />
      </div>
    ))}
    <span className="sr-only">Loading templates...</span>
  </div>
);

const Message = ({ icon, title, text, action, tone = C.faint, alert }) => (
  <div role={alert ? "alert" : undefined} style={{ textAlign: "center", padding: "56px 16px", maxWidth: 420, margin: "0 auto" }}>
    <div style={{ width: 56, height: 56, borderRadius: 14, margin: "0 auto 14px", backgroundColor: "#f1f5f9", color: tone, display: "flex", alignItems: "center", justifyContent: "center" }}>
      {icon}
    </div>
    <div style={{ fontSize: 16, fontWeight: 700, color: C.text }}>{title}</div>
    <div style={{ fontSize: 13, color: C.muted, marginTop: 6 }}>{text}</div>
    {action}
  </div>
);

/** Empty: no templates exist yet. */
export const EmptyList = ({ onCreate }) => (
  <Message
    icon={<FiInbox size={26} />}
    title="No templates yet"
    text="Create your first custom OMR template and it will appear here."
    action={<button type="button" style={{ ...S.btnPrimary, marginTop: 18 }} onClick={onCreate}>Create Template</button>}
  />
);

/** No result: the search matches nothing. */
export const NoResults = ({ onClear }) => (
  <Message
    icon={<FiSearch size={26} />}
    title="No templates found"
    text="Try a different name, or clear the search."
    action={<button type="button" style={{ ...S.btnGhost, marginTop: 18 }} onClick={onClear}>Clear search</button>}
  />
);

/** Error: the request failed. */
export const ListError = ({ message, onRetry }) => (
  <Message
    alert
    tone={C.danger}
    icon={<FiAlertTriangle size={26} />}
    title="Couldn't load templates"
    text={message || "Check your connection and try again."}
    action={<button type="button" style={{ ...S.btnPrimary, marginTop: 18 }} onClick={onRetry}>Try again</button>}
  />
);