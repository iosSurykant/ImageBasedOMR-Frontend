import React, { useEffect, useRef } from "react";

const hint = (a) => (a.issue === "multiple" ? "More than one bubble is marked" : a.issue === "blank" ? "No bubble was detected" : "Click to edit");

const QuestionsGrid = ({ answers, editing, active, onPick, onChange, onClose }) => {
  const cells = useRef({});

  useEffect(() => {
    const el = active === null ? null : cells.current[active];
    if (el && el.scrollIntoView) el.scrollIntoView({ block: "nearest" });
  }, [active]);

  return (
    <div className="df-q-grid" role="group" aria-label="Recognized questions">
      {answers.map((a, q) => (
        <div key={q} className={`df-q-item${a.issue ? " df-q-item--flag" : ""}${q === active ? " df-q-item--active" : ""}`}>
          <div className={`df-q-label${q === active ? " df-q-label--active" : ""}`}>Q{q + 1}</div>
          {editing === q ? (
            <input
              className="df-q-input"
              autoFocus
              maxLength={1}
              aria-label={`Answer for question ${q + 1}`}
              value={a.issue ? "" : a.value}
              onChange={(e) => /^[A-Da-d]?$/.test(e.target.value) && onChange(q, e.target.value.toUpperCase())}
              onBlur={onClose}
              onKeyDown={(e) => (e.key === "Enter" || e.key === "Escape") && onClose()}
            />
          ) : (
            <button
              type="button"
              ref={(el) => {
                cells.current[q] = el;
              }}
              className={`df-q-cell${a.issue ? " df-q-cell--flag" : ""}${q === active ? " df-q-cell--active" : ""}`}
              title={hint(a)}
              aria-pressed={q === active}
              onClick={() => onPick(q)}
            >
              {a.value}
            </button>
          )}
        </div>
      ))}
    </div>
  );
};

export default QuestionsGrid;