import React from "react";
import { FiAlertCircle, FiX } from "react-icons/fi";

/** "Unsaved Changes" card shown over the sheet viewer when the user leaves a sheet that was edited. */
const UnsavedChangesModal = ({ onSave, onDiscard, onCancel }) => (
  <div className="df-unsaved" role="alertdialog" aria-labelledby="df-unsaved-title" aria-describedby="df-unsaved-text">
    <button type="button" className="df-unsaved-x" aria-label="Close" onClick={onCancel}>
      <FiX size={14} />
    </button>
    <div className="df-unsaved-head">
      <FiAlertCircle size={16} className="df-unsaved-icon" aria-hidden="true" />
      <strong id="df-unsaved-title">Unsaved Changes</strong>
    </div>
    <p id="df-unsaved-text">You have unsaved changes on this sheet. If you leave now, your changes will be lost. Do you want to save before continuing or discard the changes?</p>
    <div className="df-unsaved-actions">
      <button type="button" className="df-btn df-btn--primary df-btn--sm" onClick={onSave}>Save &amp; Continue</button>
      <button type="button" className="df-btn df-btn--danger df-btn--sm" onClick={onDiscard}>Discard Changes</button>
      <button type="button" className="df-btn df-btn--ghost df-btn--sm" onClick={onCancel}>Cancel</button>
    </div>
  </div>
);

export default UnsavedChangesModal;