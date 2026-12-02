import { useEffect, useRef, useState } from 'react';
import { BsChevronDown } from 'react-icons/bs';
import { RxCross2 } from 'react-icons/rx';
import { useDispatch } from 'react-redux';
import { toast } from 'react-hot-toast';
import { updateTest } from '../../services/api/testService';
import { fetchTemplates } from '../../redux/reducers/templateSlice';
import { getCreateTestTemplates } from '../../services/api/templateService';
import { createTestAsync, fetchTestList } from '../../redux/reducers/testSlice';

// Dropdown that stays inside the modal (a native <select> list can spill outside it).
const TemplateSelect = ({ value, options, onChange, loading }) => {
    const [open, setOpen] = useState(false);
    const boxRef = useRef(null);
    const selected = options.find((o) => String(o.id) === String(value));

    useEffect(() => {
        if (!open) return undefined;
        const onDown = (e) => {
            if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false);
        };
        const onKey = (e) => {
            if (e.key === 'Escape') setOpen(false);
        };
        document.addEventListener('mousedown', onDown);
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('mousedown', onDown);
            document.removeEventListener('keydown', onKey);
        };
    }, [open]);

    return (
        <div ref={boxRef} className="relative">
            <button
                type="button"
                aria-haspopup="listbox"
                aria-expanded={open}
                onClick={() => setOpen((o) => !o)}
                className="rounded-lg border border-cd-line text-sm py-3 px-4 w-full bg-white outline-none cursor-pointer flex items-center justify-between gap-2 text-left"
            >
                <span className={`min-w-0 flex-1 truncate ${selected ? 'text-[#3f4254]' : 'text-[#a1a5b7]'}`}>
                    {selected ? selected.label : 'Select Template'}
                </span>
                <BsChevronDown
                    size={16}
                    color="#646c9a"
                    className="shrink-0 transition-transform duration-300"
                    style={{ transform: `rotate(${open ? '180deg' : '0deg'})` }}
                />
            </button>

            {open && (
                <ul
                    role="listbox"
                    className="absolute left-0 right-0 top-full z-30 mt-1 max-h-56 overflow-y-auto overflow-x-hidden rounded-lg border border-[#e2e8f0] bg-white p-1 shadow-lg m-0 list-none"
                >
                    {options.length === 0 && (
                        <li className="px-3 py-2 text-sm text-[#a1a5b7]">{loading ? 'Loading templates...' : 'No templates found'}</li>
                    )}
                    {options.map((o) => {
                        const active = String(o.id) === String(value);
                        return (
                            <li
                                key={o.id}
                                role="option"
                                aria-selected={active}
                                title={o.label}
                                onClick={() => {
                                    onChange(String(o.id));
                                    setOpen(false);
                                }}
                                className={`cursor-pointer truncate rounded-md px-3 py-2 text-sm ${
                                    active ? 'bg-[#EEF3FF] font-semibold text-[#1047D5]' : 'text-[#3f4254] hover:bg-[#f3f6f9]'
                                }`}
                            >
                                {o.label}
                            </li>
                        );
                    })}
                </ul>
            )}
        </div>
    );
};

const CreateTestModal = ({ setCreateModal, setUploadModal, formData, setFormData, templates, edit, setEdit, searchTerm, range, setPage, setIgnorePageChange }) => {
    const [isExiting, setIsExiting] = useState(false);
    const dispatch = useDispatch();

    const isEditMode = Boolean(edit);

    // "Select Template" options: GET Template/CreateTest_Template?CreatePreDesign_Temp=false
    const [templateOptions, setTemplateOptions] = useState([]);
    const [optionsLoading, setOptionsLoading] = useState(true);

    useEffect(() => {
        let alive = true;
        getCreateTestTemplates()
            .then((rows) => { if (alive) setTemplateOptions(rows); })
            .catch((err) => {
                console.error('Could not load templates:', err);
                if (alive) toast.error(err?.response?.data?.message || 'Could not load templates');
            })
            .finally(() => { if (alive) setOptionsLoading(false); });
        return () => { alive = false; };
    }, []);

    // Editing a test whose template is not in the list: keep it visible so the form still shows it
    const selectOptions = (() => {
        const current = formData.template;
        if (!current || templateOptions.some((o) => String(o.id) === String(current))) return templateOptions;
        const known = (templates || []).find((t) => String(t.id) === String(current));
        return known
            ? [...templateOptions, { id: known.id, label: known.fileName || known.templateName || `Template ${known.id}` }]
            : templateOptions;
    })();

    const userData = JSON.parse(localStorage.getItem("userData"));
    const userId = userData?.empid;

    // --- Animation & Transition Handlers ---
    const handleClose = () => {
        setIsExiting(true);
        setFormData({ template: '', testName: '', notes: '', testId: '' });
        if (setEdit) setEdit(false);
        setTimeout(() => {
            setCreateModal(false);
        }, 400);
    };

    const handleCreateAndUpload = (e) => {
        if (e) e.preventDefault();
        setIsExiting(true);

        setTimeout(() => {
            setUploadModal(true);
        }, 80);

        setTimeout(() => {
            setCreateModal(false);
        }, 580);
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => {
            const updatedData = { ...prev, [name]: value };

            // Auto-generate testId ONLY during creation mode
            if (name === 'testName' && !isEditMode) {
                const d = new Date();

                const day = String(d.getDate()).padStart(2, '0');
                const month = String(d.getMonth() + 1).padStart(2, '0');

                const hour = String(d.getHours()).padStart(2, '0');
                const minute = String(d.getMinutes()).padStart(2, '0');
                const second = String(d.getSeconds()).padStart(2, '0');
                const millisecond = String(d.getMilliseconds()).padStart(3, '0');

                const formattedDate = `${day}${month}`;
                const formattedTime = `${hour}${minute}${second}${millisecond}`;

                const safeUserId = userId || 'USER';

                updatedData.testId = `${safeUserId}/${formattedDate}${formattedTime}`;
            }
            return updatedData;
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (isEditMode) {
            try {
                const res = await updateTest(formData);
                if (res?.status === 200 || res?.status === 201) {
                    toast.success(res?.data?.message || "Updated Successfully");
                    dispatch(fetchTestList({ search: searchTerm, page: 1, range: range }));
                    setIgnorePageChange();
                    setPage(1);
                    handleClose();
                } else {
                    toast.error(res?.message || "Failed to update test");
                }
            } catch (error) {
                console.error("Error updating test:", error);
                toast.error(error || "Error updating test");
            }
        } else {
            // --- CREATE FLOW ---
            try {
                await dispatch(createTestAsync(formData)).unwrap();
                toast.success("Test Created Successfully");
                dispatch(fetchTemplates());
                dispatch(fetchTestList({ search: searchTerm, page: 1, range: range }));
                setIgnorePageChange();
                setPage(1);
                handleCreateAndUpload(e);
            } catch (error) {
                toast.error(error || "Error creating test");
            }
        }
    };

    return (
        <div className="fixed inset-0 w-screen h-screen bg-black/40 z-999 font-['Outfit',sans-serif] flex items-center justify-center p-3">
            <style>
                {`
                    @keyframes modalEnterSlow {
                        0% { opacity: 0; transform: scale(0.92) translateY(20px); }
                        100% { opacity: 1; transform: scale(1) translateY(0); }
                    }
                    @keyframes modalExitSlow {
                        0% { opacity: 1; transform: scale(1) translateY(0); }
                        100% { opacity: 0; transform: scale(0.92) translateY(-20px); }
                    }
                    .modal-anim-enter { animation: modalEnterSlow 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
                    .modal-anim-exit { animation: modalExitSlow 0.25s cubic-bezier(0.4, 0, 0.2, 1) forwards; }
                `}
            </style>

            <div className={`w-full max-w-100 bg-white rounded-2xl border border-[#eff2f5] shadow-[0px_0px_20px_0px_rgba(76,87,125,0.08)] p-6.25 ${isExiting ? 'modal-anim-exit' : 'modal-anim-enter'}`}>
                {/* Header */}
                <div className="flex justify-between items-start mb-4">
                    <div>
                        <h4 className="text-xl font-semibold text-black m-0 tracking-[0.5px]">{isEditMode ? "Update Test" : "Create New TEST"}</h4>
                        <p className="mb-0 mt-1 text-[#5e6278] text-sm">
                            Change the details to {isEditMode ? "Update Test" : "Create a New TEST"}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={handleClose}
                        className="py-1.5 px-1.5 flex justify-center items-center border-none cursor-pointer rounded-sm bg-transparent transition-colors duration-300 ease-in-out hover:bg-[#FFE0E0]"
                    >
                        <RxCross2 size={18} color="#FA1313" />
                    </button>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit}>
                    {/* Template Select */}
                    <div className="mb-3 relative">
                        <label className="text-sm font-semibold text-[#3f4254] mb-2 block">
                            Template <span className="text-[#f64e60]">*</span>
                        </label>
                        <TemplateSelect
                            value={formData.template}
                            options={selectOptions}
                            loading={optionsLoading}
                            onChange={(v) => handleChange({ target: { name: 'template', value: v } })}
                        />
                        {/* keeps the browser's "required" check working */}
                        <input
                            tabIndex={-1}
                            aria-hidden="true"
                            required
                            value={formData.template || ''}
                            onChange={() => {}}
                            className="absolute bottom-0 left-1/2 h-0 w-0 opacity-0 pointer-events-none"
                        />
                    </div>

                    {/* Test Name Input */}
                    <div className="mb-3">
                        <label className="text-sm font-semibold text-[#3f4254] mb-2 block">
                            Test Name <span className="text-[#f64e60]">*</span>
                        </label>
                        <input
                            type="text"
                            name="testName"
                            maxLength={30}
                            value={formData.testName}
                            placeholder="Enter test name"
                            onChange={handleChange}
                            className="rounded-lg border border-cd-line text-sm text-[#3f4254] py-3 px-4 w-full bg-white outline-none"
                            required
                        />
                    </div>

                    {/* Test ID (Read Only / Auto-generated) */}
                    <div className="mb-3">
                        <label className="text-sm font-semibold text-[#3f4254] mb-2 block">
                            Test Id {isEditMode ? '' : '(Auto Generated)'}
                        </label>
                        <input
                            type="text"
                            name="testId"
                            value={formData.testId}
                            readOnly
                            className="rounded-lg border border-[#eff2f5] text-sm text-[#646c9a] py-3 px-4 w-full bg-[#f4f6f9] outline-none"
                        />
                    </div>

                    {/* Notes Input */}
                    <div className="mb-4">
                        <label className="text-sm font-semibold text-[#3f4254] mb-2 block">
                            Notes <span className="text-[#f64e60]">*</span>
                        </label>
                        <textarea
                            name="notes"
                            rows="4"
                            value={formData.notes}
                            maxLength={60}
                            required
                            placeholder="Enter notes about this test..."
                            onChange={handleChange}
                            className="rounded-lg border border-[#e2e8f0] text-sm text-[#3f4254] py-3 px-4 w-full bg-white outline-none resize-none"
                        ></textarea>
                        <div className="text-right text-xs text-[#6c757d] mt-1">
                            {(formData.notes || '').length}/60
                        </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex justify-end items-center pt-2">
                        <button
                            type="button"
                            className="text-sm bg-[#f3f6f9] border-none text-[#737373] font-medium rounded-md py-2.5 px-5 cursor-pointer mr-3 transition-colors duration-150 hover:bg-[#D3D8DE]"
                            onClick={handleClose}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="text-sm tracking-[0.5px] border-none text-white font-medium rounded-md py-2.5 px-6 cursor-pointer bg-linear-to-l from-[#3969FE] to-[#1047D5]"
                        >
                            {isEditMode ? "Update TEST" : "Create TEST"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default CreateTestModal;