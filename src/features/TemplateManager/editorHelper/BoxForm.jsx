/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useState } from 'react';
import { IoIosArrowDown } from 'react-icons/io';

import { isFormPanelOpen } from "../../../redux/reducers/tempControlSlice";
import { useDispatch, useSelector } from 'react-redux';
import { saveBox, defaultBoxData } from '../../../redux/reducers/boxSlice';
import { toast } from 'react-hot-toast';
import CustomSwitch from '../../../components/common/customSwitch';

// Kept outside the component so the open accordion section survives re-renders/remounts
let lastOpenSection = 1;

const QUESTION_NAME_REGEX = /^[qQ]\d+-[qQ]\d+$/;

const MappingForm = () => {
  const dispatch = useDispatch();
  const [openSection, setOpenSection] = useState(lastOpenSection);
  const [formData, setFormData] = useState(defaultBoxData);

  // Get currently selected box
  const selectedBox = useSelector((state) => {
    const selectedId = state.BoxData.selectedBoxId;
    return selectedId ? state.BoxData.boxes.find(b => b.id === selectedId) : null;
  });

  const intensityValues = [0.01, 30, 45, 60, 75, 90, 100];

  const intensityIndex = intensityValues.indexOf(
    formData.bubbleIntensity
  );

  const handleIntensityChange = (e) => {
    const index = Number(e.target.value);

    setFormData((prev) => ({
      ...prev,
      bubbleIntensity: intensityValues[index],
    }));
  };

  useEffect(() => {
    if (selectedBox) {
      setFormData(selectedBox);
    } else {
      setFormData({ ...defaultBoxData });
    }
    // Only re-sync when a different box is selected, not on every live slider update
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedBox?.id]);

  const closePanel = () => {
    dispatch(isFormPanelOpen(false));
  };

  const handleToggle = (key) => {
    setFormData((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleSection = (id) => {
    setOpenSection((prev) => {
      const next = prev === id ? null : id;
      lastOpenSection = next;
      return next;
    });
  };

  const handleSave = () => {
    if (
      formData.fieldName === "" ||
      formData.totalCol === null ||
      formData.totalRow === null ||
      !formData.fieldType ||
      formData.allowMultiple === ""
    ) {
      toast.error("Please fill all the required fields");
      return;
    }

    // CHANGED: validate question field name format here (on save) instead of on every keystroke
    if (
      formData.fieldType === "questionfield" &&
      !QUESTION_NAME_REGEX.test((formData.fieldName || "").trim())
    ) {
      toast.error("Use format q1-q10 or Q1-Q10");
      return;
    }

    // CHANGED: convert the raw Custom string to an array only when saving
    const payload = {
      ...formData,
      Custom: Array.isArray(formData.Custom)
        ? formData.Custom
        : (formData.Custom || '')
            .split(',')
            .map((v) => v.trim())
            .filter(Boolean),
    };

    dispatch(saveBox(payload));
    dispatch(isFormPanelOpen(false));
  };

  const handleChange = (e) => {
    const { name, value, type } = e.target;

    if (name === "fieldType" && value === "questionfield") {
      if (!QUESTION_NAME_REGEX.test((formData.fieldName || "").trim())) {
        toast.error("Use format q1-q10 or Q1-Q10");
        return;
      }
    }

    // CHANGED: removed the block that blocked editing fieldName when
    // fieldType was "questionfield" (it showed a wrong message and
    // made the name uneditable)

    // CHANGED: no more split/filter for "Custom" here. Keep the raw string
    // so the comma (and spaces) stay in the input while typing.
    const parsedValue = type === 'number' || type === 'range'
      ? (value === '' ? '' : Number(value))
      : value;

    setFormData((prev) => ({ ...prev, [name]: parsedValue }));

    if (selectedBox && (name === 'bubbleIntensity' || name === 'radius')) {
      const updateData = {};
      updateData[name] = parsedValue;
      updateData.id = selectedBox.id;
      dispatch(saveBox(updateData));
    }
  };

  const inputClass = "w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-0";
  const labelClass = "mb-1 block text-sm font-semibold tracking-wide text-gray-600";

  const accordionItems = [
    {
      id: 1,
      title: "1. GRID METRICS",
      content: (
        <div className="flex flex-wrap -mx-2">
          <div className="w-1/2 px-2 mb-3">
            <label className={labelClass}>
              Rows <span className="text-red-600">*</span>
            </label>
            <input
              type="number"
              className={inputClass}
              name="totalRow"
              value={formData.totalRow ?? ''}
              onChange={handleChange}
            />
          </div>
          <div className="w-1/2 px-2 mb-3">
            <label className={labelClass}>
              Columns <span className="text-red-600">*</span>
            </label>
            <input
              type="number"
              className={inputClass}
              name="totalCol"
              value={formData.totalCol ?? ''}
              onChange={handleChange}
            />
          </div>
        </div>
      ),
    },
    {
      id: 2,
      title: '2. IDENTIFICATION MAPPING',
      content: (
        <div>
          <div className="mb-3">
            <label className={labelClass}>
              Field Name <span className="text-red-600">*</span>
            </label>
            <input
              type="text"
              className={inputClass}
              placeholder="Enter Field Name"
              name="fieldName"
              value={formData.fieldName || ''}
              onChange={handleChange}
            />
          </div>

          <div className="mb-3">
            <label className={labelClass}>
              Field Type <span className="text-red-600">*</span>
            </label>
            <div className="relative">
              <select
                className={`${inputClass} pr-8`}
                style={{ appearance: "none" }}
                name="fieldType"
                required
                value={formData.fieldType || ''}
                onChange={handleChange}
              >
                <option value="">Choose Field Type</option>
                <option value="formfield">Form Field</option>
                <option value="questionfield">Question Field</option>
                <option value="barcode">Barcode</option>
                <option value="lithocode">Lithocode</option>
              </select>
              <IoIosArrowDown
                className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-500 text-[18px]"
              />
            </div>
          </div>

          <div className="flex flex-wrap -mx-2">
            <div className="w-1/2 px-2 mb-3">
              <label className={labelClass}>Reading Direction</label>
              <div className="relative">
                <select
                  className={`${inputClass} pr-8`}
                  style={{ appearance: "none" }}
                  name="ReadingDirection"
                  value={formData.ReadingDirection || 'Column'}
                  onChange={handleChange}
                >
                  <option value="Row">Row</option>
                  <option value="Column">Column</option>
                </select>
                <IoIosArrowDown
                  className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-500 text-[18px]"
                />
              </div>
            </div>

            <div className="w-1/2 px-2 mb-3">
              <div className="flex items-center justify-between mt-4">
                <span className="mb-0 text-sm font-semibold tracking-wide text-gray-600">Allow Multiple</span>
                <CustomSwitch
                  id="allowMultiple"
                  checked={Boolean(formData.allowMultiple)}
                  onChange={() => handleToggle('allowMultiple')}
                />
              </div>
            </div>
          </div>

          {!formData.allowMultiple ? (
            <div className="mb-3">
              <label className={labelClass}>Blank Value</label>
              <input
                type="text"
                className={inputClass}
                placeholder="e.g. #"
                name="blankOuputSymbol"
                value={formData.blankOuputSymbol || ''}
                onChange={handleChange}
              />
            </div>
          ) : (
            <div className="flex flex-wrap -mx-2">
              <div className="w-1/2 px-2 mb-3">
                <label className={labelClass}>
                  Multiple Value <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  className={inputClass}
                  placeholder="e.g. *"
                  required
                  name="multipleBubbleOutput"
                  value={formData.multipleBubbleOutput || ''}
                  onChange={handleChange}
                />
              </div>
              <div className="w-1/2 px-2 mb-3">
                <label className={labelClass}>Blank Value</label>
                <input
                  type="text"
                  className={inputClass}
                  placeholder="e.g. #"
                  name="blankOuputSymbol"
                  value={formData.blankOuputSymbol || ''}
                  onChange={handleChange}
                />
              </div>
            </div>
          )}
        </div>
      ),
    },
    {
      id: 3,
      title: '3. FIELD RULES',
      content: (
        <div>
          <div className="mb-3">
            <label className={labelClass}>
              Field Value <span className="text-red-600">*</span>
            </label>
            <div className="relative">
              <select
                className={`${inputClass} pr-8`}
                style={{ appearance: "none" }}
                name="fieldValue"
                required
                value={formData.fieldValue || 'integer'}
                onChange={handleChange}
              >
                <option value="Integer">Numeric</option>
                <option value="Alphabet">Alphabet</option>
                <option value="Custom">Custom</option>
              </select>
              <IoIosArrowDown
                className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-500 text-[18px]"
              />
            </div>
          </div>

          {formData.fieldValue === "Custom" && (
            <div className="mb-3">
              <label className={labelClass}>Custom Value</label>
              {/* CHANGED: shows the raw string while typing; joins only if it's an array (saved box) */}
              <input
                type="text"
                className={inputClass}
                placeholder="With comma"
                name="Custom"
                value={
                  Array.isArray(formData.Custom)
                    ? formData.Custom.join(', ')
                    : (formData.Custom || '')
                }
                onChange={handleChange}
              />
            </div>
          )}
        </div>
      ),
    },
    {
      id: 4,
      title: '4. THRESHOLDS & SIZING',
      content: (
        <div className="">
          <div>
            <label className="flex items-center justify-between text-sm font-semibold tracking-wide text-gray-600 mb-1">
              <span className="font-semibold tracking-wide">Intensity</span>

              <span className="px-3 py-1 rounded bg-gray-100 text-blue-600 font-semibold text-xs">
                {formData.bubbleIntensity ?? 30}
              </span>
            </label>

            <input
              type="range"
              min="0"
              max="6"
              step="1"
              className="w-full accent-blue-600 cursor-pointer"
              name="bubbleIntensity"
              value={intensityIndex >= 0 ? intensityIndex : 1}
              onChange={handleIntensityChange}
            />
          </div>
          <div className="mt-3">
            <label className="flex items-center justify-between text-sm font-semibold tracking-wide text-gray-600 mb-1">
              <span className="font-semibold tracking-wide">Bubble Size</span>
              <span className="px-3 py-1 rounded bg-gray-100 text-blue-600 font-semibold text-xs">
                {formData.radius ?? 0.4}
              </span>
            </label>
            <input
              type="range"
              step={0.001}
              className="w-full accent-blue-600 cursor-pointer"
              name="radius"
              value={formData.radius ?? 0.4}
              onChange={handleChange}
              min="0.01"
              max="0.7"
            />
          </div>
        </div>
      ),
    },
  ];

  return (
    <div
      className="rounded-lg overflow-hidden flex flex-col h-full bg-[#f8fafd]"
      style={{ boxShadow: "rgba(0, 0, 0, 0.11) -3px 0px 6px 0px" }}
    >
      {/* Main Content Area */}
      <div className="p-0 overflow-auto bg-white grow">
        <h5 className="pl-4 pt-4 pb-2 uppercase text-sm font-bold tracking-[1px] text-gray-800">
          Mapping box form
        </h5>

        <div>
          {accordionItems.map((item) => (
            <div key={item.id} className="border-b border-gray-100">
              <button
                type="button"
                className="py-3 px-4 flex justify-between items-center w-full border-0 outline-none cursor-pointer"
                style={{
                  color: '#4c5c75',
                  fontSize: '0.85rem',
                  fontWeight: "600",
                  letterSpacing: "1px",
                  backgroundColor: openSection === item.id ? '#ffffff' : 'transparent',
                }}
                onClick={() => toggleSection(item.id)}
              >
                <span>{item.title}</span>
                <span
                  style={{
                    transform: openSection === item.id ? 'rotate(180deg)' : 'rotate(0deg)',
                    transition: 'transform 0.2s',
                  }}
                >
                  <IoIosArrowDown size={18} color="#6c757d" />
                </span>
              </button>

              {openSection === item.id && (
                <div className="px-4 py-2 bg-white border-t border-gray-100">
                  {item.content}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Shared Footer Area */}
      <div className="bg-white border-t border-gray-200 p-3">
        <div className="p-3 rounded flex justify-between items-center mb-3"
          style={{ background: "#F1F4FC" }}>
          <div>
            <h6 className="mb-1 font-bold text-[0.9rem] text-[#3d4d65]">
              Detect Best Bubble
            </h6>
            <small className="text-xs text-gray-500">Resolves Multi-Scanned Noise</small>
          </div>
          <CustomSwitch
            id="bestBubble"
            checked={Boolean(formData.best_bubble)}
            onChange={() => handleToggle('best_bubble')}
            label="Best Bubble"
            showStatus
          />
        </div>

        {/* Global Action Buttons */}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={closePanel}
            className="flex-1 font-bold py-2 text-sm rounded border-0 cursor-pointer"
            style={{ color: '#686F94', backgroundColor: '#EFEFEF' }}>
            Cancel
          </button>
          <button
            onClick={handleSave}
            type="button"
            className="flex-1 font-bold py-2 text-white text-sm rounded border-0 cursor-pointer"
            style={{ background: 'linear-gradient(270deg, #3969FE, #1047D5)' }}>
            Save
          </button>
        </div>
      </div>
    </div>
  );
};

export default MappingForm;