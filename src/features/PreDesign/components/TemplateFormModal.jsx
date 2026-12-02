/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useRef, useState } from "react";
import { RxCross2 } from "react-icons/rx";
import { BsChevronDown } from "react-icons/bs";
import { LuLayoutTemplate } from "react-icons/lu";
import ModalShell from "./ModalShell";
import OmrPreview from "./OmrPreview";
import { BASIC_FIELD_OPTIONS, QUESTION_LIMITS, getErrorMessage, getTemplateBlocks } from "../../../services/api/PDService"
import { WIDE_MODAL, closeIconBtn, focusRing, ghostBtn, iconBadge, inputCls, labelCls, modalHead, previewFrame, primaryBtn, readOnlyCls } from "../pdUi";


const TemplateFormModal = ({ mode, item, templateOptions = [], onClose, onSubmit }) => {
  const isEdit = mode === "edit";

  const [form, setForm] = useState({
    templateId: item?.templateId !== undefined && item?.templateId !== null ? String(item.templateId) : "",
    name: item?.name || "",
    fields: item?.fields || [],
    questions: item?.questions || "",
  });
  const [pick, setPick] = useState("");
  const [blockNames, setBlockNames] = useState([]); // blocks found on the selected template's sheet
  const [blocksState, setBlocksState] = useState("idle"); // idle | loading | done
  const firstLoad = useRef(true);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({}); // which fields are invalid
  const [banner, setBanner] = useState(""); // message shown inside the modal (toasts can hide behind it)

  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  // Read the blocks (Roll Number, Paper Code ...) whenever the template changes
  useEffect(() => {
    if (!form.templateId) {
      setBlockNames([]);
      setBlocksState("idle");
      return undefined;
    }
    let alive = true;
    setBlocksState("loading");
    getTemplateBlocks(form.templateId).then((blocks) => {
      if (!alive) return;
      const names = [...new Set(blocks.map((b) => b.name))];
      setBlockNames(names);
      setBlocksState("done");
      const initial = firstLoad.current;
      firstLoad.current = false;
      if (initial && isEdit) return; // editing: keep what was saved
      // new template picked: start with every block on the sheet; the admin removes what they don't want
      setForm((p) => ({ ...p, fields: names }));
      setPick("");
    });
    return () => {
      alive = false;
    };
  }, [form.templateId, isEdit]);

  const set = (key, value) => {
    setForm((p) => ({ ...p, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: false }));
  };
  // options come from the selected template's own blocks; the fixed list is only a fallback
  const fieldOptions = blockNames.length ? blockNames : BASIC_FIELD_OPTIONS;
  const remaining = fieldOptions.filter((f) => !form.fields.includes(f));
  const addField = () => {
    if (!pick || form.fields.includes(pick)) return;
    set("fields", [...form.fields, pick]);
    setPick("");
  };

  // keep the saved value selectable even if it isn't in the option list
  const options =
    !form.templateId || templateOptions.some((o) => String(o.id) === form.templateId)
      ? templateOptions
      : [...templateOptions, { id: form.templateId, label: `Template ${form.templateId}` }];

  const selected = options.find((o) => String(o.id) === form.templateId);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const questions = Number(form.questions);

    const bad = {};
    let msg = "";
    if (!form.templateId) {
      bad.templateId = true;
      msg = "Select a template";
    }
    if (!form.name.trim()) {
      bad.name = true;
      msg = msg || "Enter a name";
    }
    if (!Number.isInteger(questions) || questions < QUESTION_LIMITS.min || questions > QUESTION_LIMITS.max) {
      bad.questions = true;
      msg = msg || `Question range must be a whole number from ${QUESTION_LIMITS.min} to ${QUESTION_LIMITS.max}`;
    }
    setErrors(bad);
    setBanner(msg);
    if (msg) return;

    setSaving(true);
    try {
      await onSubmit({
        templateId: form.templateId,
        name: form.name.trim(),
        fields: form.fields,
        questions,
        // send the image on create, or when the template choice changed on edit
        imgUrl:
          !isEdit || String(form.templateId) !== String(item?.templateId)
            ? selected?.imgUrl
            : undefined,
      });
    } catch (err) {
      setBanner(getErrorMessage(err));
    } finally {
      if (mounted.current) setSaving(false);
    }
  };

  return (
    <ModalShell
      label={isEdit ? "Update template" : "Create template"}
      onClose={onClose}
      closeOnBackdrop={false}
      maxWidth={WIDE_MODAL}
      closeOnEscape={!saving}
    >
      <form noValidate onSubmit={handleSubmit}>
        <div className={modalHead}>
          <div className="flex items-center gap-3">
            <span className={iconBadge}>
              <LuLayoutTemplate size={18} />
            </span>
            <div>
              <div className="text-base font-semibold text-slate-900">{isEdit ? "Update Template" : "Create Template"}</div>
              <div className="text-xs text-slate-500">Pick a base sheet, name it and choose the basic fields.</div>
            </div>
          </div>
          <button type="button" aria-label="Close" disabled={saving} onClick={onClose} className={closeIconBtn}>
            <RxCross2 size={17} />
          </button>
        </div>

        <div className="flex flex-wrap gap-5 p-5">
          {/* Preview of the selected template */}
          <div className="mx-auto w-full max-w-[460px] flex-[1_1_320px] self-start">
            <div className={previewFrame}>
              <div className="aspect-[200/280] bg-white shadow-[0_8px_24px_rgba(15,23,42,0.15)]">
                <OmrPreview src={selected?.imgUrl || item?.imgUrl} alt="Template preview" />
              </div>
            </div>
            <div className="mt-2 text-center text-[11px] text-slate-500">Preview follows the selected template</div>
          </div>

          {/* Fields */}
          <div className="min-w-0 flex-[2_1_280px]">
            <div className="relative mb-4">
              <label htmlFor="pd-template" className={labelCls}>
                Select Template <span className="text-rose-500">*</span>
              </label>
              <select
                id="pd-template"
                className={`${inputCls} cursor-pointer appearance-none pr-10 ${form.templateId ? "" : "!text-slate-400"} ${errors.templateId ? "!border-rose-400" : ""}`}
                value={form.templateId}
                onChange={(e) => set("templateId", e.target.value)}
              >
                <option value="" disabled hidden>
                  Select template
                </option>
                {options.map((o) => (
                  <option key={o.id} value={String(o.id)}>
                    {o.label}
                  </option>
                ))}
              </select>
              <BsChevronDown size={14} className="pointer-events-none absolute bottom-3.5 right-3.5 text-slate-400" />
            </div>

            <div className="mb-4">
              <label htmlFor="pd-id" className={labelCls}>
                Template ID
              </label>
              <input id="pd-id" readOnly value={form.templateId} placeholder="Auto-filled when you select a template" className={`${inputCls} ${readOnlyCls}`} />
            </div>

            <div className="mb-4">
              <label htmlFor="pd-name" className={labelCls}>
                Name <span className="text-rose-500">*</span>
              </label>
              <input
                id="pd-name"
                className={`${inputCls} ${errors.name ? "!border-rose-400" : ""}`}
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                placeholder="e.g. Dr. C. V. Raman University"
              />
            </div>

            <div className="mb-4">
              <label htmlFor="pd-field-pick" className={labelCls}>
                Basic Field
              </label>
              <p className="m-0 mb-2 text-xs text-slate-500">
                {blocksState === "loading"
                  ? "Reading the sheet layout..."
                  : blockNames.length
                    ? "These are the blocks on the selected sheet. Only the ones listed below are printed; the others are left blank."
                    : blocksState === "done"
                      ? "This template has no saved layout yet, so the standard list is shown. Nothing is hidden when printing."
                      : "Select a template to see the fields on its sheet."}
              </p>
              <div className="flex gap-2">
                <select
                  id="pd-field-pick"
                  className={`${inputCls} cursor-pointer ${pick ? "" : "!text-slate-400"}`}
                  value={pick}
                  disabled={!remaining.length}
                  onChange={(e) => setPick(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addField();
                    }
                  }}
                >
                  <option value="">{remaining.length ? "Select a field to add" : "All fields added"}</option>
                  {remaining.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
                <button type="button" onClick={addField} disabled={!pick} className={`${primaryBtn} shrink-0 !px-4`}>
                  + Add
                </button>
              </div>

              {form.fields.length === 0 ? (
                <p className="m-0 mt-2 text-xs text-slate-400">No fields added yet.</p>
              ) : (
                <ol className="m-0 mt-3 list-none space-y-2 p-0">
                  {form.fields.map((f, i) => (
                    <li key={f} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-sm">
                      <span className="grid size-6 shrink-0 place-items-center rounded-full bg-blue-50 text-[11px] font-semibold text-blue-700">{i + 1}</span>
                      <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-700">{f}</span>
                      <button
                        type="button"
                        aria-label={`Remove ${f}`}
                        onClick={() => set("fields", form.fields.filter((x) => x !== f))}
                        className={`inline-flex cursor-pointer rounded-md border-none bg-transparent p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-500 ${focusRing}`}
                      >
                        <RxCross2 size={14} />
                      </button>
                    </li>
                  ))}
                </ol>
              )}
            </div>

            <div className="mb-4">
              <label htmlFor="pd-questions" className={labelCls}>
                Question Range
              </label>
              <input
                id="pd-questions"
                className={`${inputCls} tabular-nums ${errors.questions ? "!border-rose-400" : ""}`}
                type="number"
                inputMode="numeric"
                min={QUESTION_LIMITS.min}
                max={QUESTION_LIMITS.max}
                value={form.questions}
                onChange={(e) => set("questions", e.target.value)}
                placeholder={`${QUESTION_LIMITS.min} to ${QUESTION_LIMITS.max}`}
              />
            </div>

            {banner && (
              <div role="alert" className="mb-3 rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 ring-1 ring-rose-200">
                {banner}
              </div>
            )}

            <div className="flex justify-end gap-2.5 pt-1">
              <button type="button" onClick={onClose} disabled={saving} className={ghostBtn}>
                Close
              </button>
              <button type="submit" disabled={saving} className={`${primaryBtn} ${saving ? "!cursor-wait" : ""}`}>
                {saving ? (
                  <>
                    <span className="size-4 animate-spin rounded-full border-2 border-white/45 border-t-white motion-reduce:animate-none" /> Saving...
                  </>
                ) : isEdit ? (
                  "Update"
                ) : (
                  "Save"
                )}
              </button>
            </div>
          </div>
        </div>
      </form>
    </ModalShell>
  );
};

export default TemplateFormModal;