import { useState, useRef, useEffect, useCallback } from 'react';
import { IoMdClose } from 'react-icons/io';
import { FiUploadCloud } from 'react-icons/fi';
import { useDispatch } from 'react-redux';
import { addTemplate } from '../../redux/reducers/templateSlice';
import { toast } from 'react-hot-toast';
import { fetchTemplates } from '../../redux/reducers/templateSlice';
import { useNavigate } from 'react-router-dom';

const ANIM_MS = 200;

const CreateTemplateModal = ({ isOpen, onClose, onCreated }) => {
    const dispatch = useDispatch();
    const fileInputRef = useRef(null);
    const navigate = useNavigate();
    const [formData, setFormData] = useState({
        name: '',
        description: '',
        file: null
    });

    const [closing, setClosing] = useState(false);

    // Animate out, then actually close and reset the form
    const handleClose = useCallback(() => {
        if (closing) return;
        setClosing(true);
        setTimeout(() => {
            setClosing(false);
            setFormData({ name: '', description: '', file: null });
            onClose();
        }, ANIM_MS);
    }, [closing, onClose]);

    // Close on Esc
    useEffect(() => {
        if (!isOpen) return;
        const onKeyDown = (e) => {
            if (e.key === 'Escape') handleClose();
        };
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [isOpen, handleClose]);

    if (!isOpen) return null;
    const userData = JSON.parse(localStorage.getItem("userData"));
    const empId = userData?.empid;

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleFileChange = (e) => {
        if (e.target.files && e.target.files[0]) {
            setFormData(prev => ({ ...prev, file: e.target.files[0] }));
            toast.success("File Uploaded successfully");
        }
    };

    const triggerFileInput = () => {
        fileInputRef.current.click();
    };

    const handleFormSubmit = async (e) => {
        e.preventDefault();

        if (!empId || !formData.name.trim() || !formData.file) {
            toast.error("Please fill all the fields");
            return;
        }

        try {
            const res = await dispatch(
                addTemplate({
                    templateName: formData.name.trim(),
                    description: formData.description,
                    image: formData.file,
                    empId: empId,
                })
            );

            if (addTemplate.fulfilled.match(res)) {
                const id = res.payload.data[0].id;

                dispatch(fetchTemplates());
                if (onCreated) onCreated();

                toast.success(res.payload?.message || "Template added successfully");
                handleClose();

                navigate(`/app/template/create-template/${id}`);
            } else {
                // Show the API's own message (e.g. duplicate template name).
                // Modal stays open so the user can change the name.
                const apiMessage =
                    res.payload?.message ||
                    res.payload?.error ||
                    (typeof res.payload === "string" ? res.payload : null) ||
                    res.error?.message ||
                    "Failed to add template";
                toast.error(apiMessage);
            }
        } catch (error) {
            toast.error(
                error?.response?.data?.message || error?.message || "Something went wrong"
            );
        }
    };

    return (
        <div className={`fixed inset-0 z-1050 flex items-center justify-center bg-black/40 font-['Outfit'] ${closing ? 'tpl-modal-out' : 'tpl-modal-in'}`}
            onClick={handleClose}>
            <style>{`
                @keyframes tplModalFadeIn  { from { opacity: 0 } to { opacity: 1 } }
                @keyframes tplModalFadeOut { from { opacity: 1 } to { opacity: 0 } }
                @keyframes tplModalPopIn   { from { opacity: 0; transform: translateY(12px) scale(.97) } to { opacity: 1; transform: none } }
                @keyframes tplModalPopOut  { from { opacity: 1; transform: none } to { opacity: 0; transform: translateY(12px) scale(.97) } }
                .tpl-modal-in  { animation: tplModalFadeIn  ${ANIM_MS}ms ease-out both }
                .tpl-modal-out { animation: tplModalFadeOut ${ANIM_MS}ms ease-in  both; pointer-events: none }
                .tpl-modal-in  > div { animation: tplModalPopIn  ${ANIM_MS}ms ease-out both }
                .tpl-modal-out > div { animation: tplModalPopOut ${ANIM_MS}ms ease-in  both }
                @media (prefers-reduced-motion: reduce) { .tpl-modal-in, .tpl-modal-out, .tpl-modal-in > div, .tpl-modal-out > div { animation: none } }
            `}</style>
            <div className="relative w-[80%] max-w-112.5 rounded-2xl bg-white p-8 shadow-[0_10px_30px_rgba(0,0,0,0.08)]"
                onClick={(e) => e.stopPropagation()} >

                {/* Close Button */}
                <button className="absolute top-8 right-5 cursor-pointer border-none bg-transparent p-2 rounded-md text-[20px] text-red-500 hover:bg-red-100 ease-in duration-300"
                    onClick={handleClose}
                    aria-label="Close modal" >
                    <IoMdClose />
                </button>

                {/* Modal Header */}
                <h3 className="mb-1 text-[22px] tracking-normal font-semibold text-[#0a1d4a]">
                    Create New Template
                </h3>
                <p className="mb-7 text-[15px] text-[#5b6b85]">
                    Add a new OMR template to get started.
                </p>

                <form onSubmit={handleFormSubmit}>

                    {/* Template Name Input */}
                    <div className="mb-4">
                        <label className="mb-2.5 block text-[15px] font-semibold tracking-wide text-[#2d3d5d]">
                            Template Name
                        </label>
                        <input
                            type="text"
                            name="name"
                            maxLength={35}
                            className="h-auto w-full rounded-lg border border-[#e2eaf2] px-4 py-3 text-[14px] text-[#2d3d5d] outline-none focus:ring-2 focus:ring-blue-100"
                            placeholder="Enter template name"
                            value={formData.name}
                            onChange={handleInputChange}
                            required
                        />
                    </div>

                    {/* Description Input */}
                    <div className="mb-4">
                        <label className="mb-[10px] block text-[15px] font-semibold  tracking-wide text-[#2d3d5d]">
                            Description
                        </label>
                        <textarea
                            name="description"
                            className="min-h-[120px] w-full resize-none rounded-lg border border-[#e2eaf2] px-4 py-[14px] text-[14px] text-[#2d3d5d] outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            placeholder="Enter brief description..."
                            value={formData.description}
                            onChange={handleInputChange}
                        />
                    </div>

                    {/* Upload Dropzone Container */}
                    <div className="mb-0">
                        <label className="mb-2.5 block text-[15px] font-semibold tracking-wide text-[#2d3d5d]">
                            Upload Template File
                        </label>
                        <div className="mb-8 rounded-lg border-2 border-dashed border-[#d1db67] bg-white px-5 py-8 text-center transition-all duration-300 hover:border-2 hover:bg-blue-100/20 hover:border-blue-500">
                            <div className="mb-3.5 inline-flex h-12 w-12 items-center justify-center rounded-[10px] bg-[#eef2ff] text-[#1d52e5]">
                                <FiUploadCloud size={22} />
                            </div>
                            <div className="mb-1 text-[15px] font-semibold  tracking-wide text-[#2d3d5d]">
                                Upload OMR Template
                            </div>
                            <div className="mb-4 text-[13px] text-[#8a99ad]">
                                {formData.file ? `Selected: ${formData.file.name}` : 'PNG, JPG (Max, 10 MB)'}
                            </div>

                            {/* Native Hidden File Input */}
                            <input
                                type="file"
                                ref={fileInputRef}
                                onChange={handleFileChange}
                                accept=".png, .jpg, .jpeg"
                                className="hidden"
                            />

                            <button
                                type="button"
                                className="rounded-lg border border-[#e2eaf2]  tracking-wide bg-white px-5 py-2 text-[14px] font-semibold text-[#2d3d5d] shadow-[0_2px_4px_rgba(0,0,0,0.02)] hover:bg-slate-50 cursor-pointer"
                                onClick={triggerFileInput}
                            >
                                Choose File
                            </button>
                        </div>
                    </div>

                    {/* Submit Action Button */}
                    <div className="flex justify-end">
                        <button type="submit"
                            className="rounded-lg border border-blue-600 bg-blue-600 px-6 py-3 text-[15px] font-semibold tracking-wide text-white shadow-[0_4px_12px_rgba(37,99,235,0.2)] hover:bg-blue-700 cursor-pointer"
                        >
                            Create Template
                        </button>
                    </div>

                </form>
            </div>
        </div>
    );
};

export default CreateTemplateModal;