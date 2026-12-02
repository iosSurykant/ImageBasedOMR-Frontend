import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from "react-hot-toast";
import { isMergePanelOpen } from "../../../redux/reducers/tempControlSlice";
import { IoClose } from 'react-icons/io5';
import { saveMergeData } from "../../../redux/reducers/boxSlice";
import { MdMergeType } from 'react-icons/md';

const MergeModal = ({ isOpen = true, onClose }) => {
    const dispatch = useDispatch();
    const [step, setStep] = useState(1);
    const [selectedBoxIds, setSelectedBoxIds] = useState(['BX-7829', 'BX-3345']);
    const [masterName, setMasterName] = useState('');

    const boxes = useSelector((state) => state.BoxData.boxes);

    if (!isOpen) return null;

    const handleSelectAll = (e) => {
        if (e.target.checked) {
            setSelectedBoxIds(boxes.map((b) => b.id));
        } else {
            setSelectedBoxIds([]);
        }
    };

    const handleToggleBox = (id) => {
        setSelectedBoxIds((prev) =>
            prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
        );
    };

    const handleProceedToStep2 = () => {
        if (selectedBoxIds.length === 1) {
            toast.warning('Please select at least two box to merge.');
            return;
        }
        setStep(2);
    };

    const handleFinalSubmit = () => {
        const trimmedMasterName = masterName.trim();

        if (!trimmedMasterName) {
            toast.warning('Please enter a Master Name');
            return;
        }

        const selectedBoxes = boxes.filter((b) =>
            selectedBoxIds.includes(b.id)
        );

        const mergedFields = selectedBoxes.map((box) => ({
            ...box,
            subName: box.fieldName,
            fieldName: trimmedMasterName,
            mergedInto: trimmedMasterName,
            isMerged: true,
        }));    

        const payload = {
            masterName: trimmedMasterName,
            mergedBoxes: mergedFields,
        };

        dispatch(saveMergeData(payload));
        toast.success('Master record created successfully!');

        setStep(1);
        setMasterName('');
        setSelectedBoxIds([]);
        dispatch(isMergePanelOpen());

        if (onClose) onClose();
    };

    const handleCloseModal = () => {
        dispatch(isMergePanelOpen());
        if (onClose) onClose();
    };

    return (
        <div className="fixed inset-0 z-[1050] flex items-center justify-center bg-[rgba(15,23,42,0.4)] backdrop-blur-[1px] font-[outfit] transition-all duration-200 ease-in-out">
            <div className={`w-full mx-5 transition-all duration-300 ${step === 1 ? 'max-w-[880px]' : 'max-w-[480px]'}`}>
                <div className="relative rounded-[24px] bg-white border-0 shadow-[0_25px_50px_-12px_rgba(15,23,42,0.25)] overflow-hidden">

                    <button
                        type="button"
                        onClick={handleCloseModal}
                        className="absolute right-5 top-5 z-10 flex h-8 w-8 items-center justify-center rounded-lg bg-[#F3F4F6] text-[#9CA3AF] border-0 cursor-pointer transition-all duration-150 hover:bg-[#E5E7EB] hover:text-[#4B5563]"
                    >
                        <IoClose size={20} />
                    </button>

                    {/* STEP 1: SELECT BOXES */}
                    {step === 1 && (
                        <>
                            {/* Header */}
                            <div className="bg-white px-6 pt-6 pb-4 rounded-t-[24px]">
                                <h5 className="mb-1 text-[1.5rem] font-bold text-[#111827] tracking-[-0.01em]">
                                    Select Boxes to Merge
                                </h5>
                                <p className="mb-0 text-[0.9rem] text-[#6B7280] leading-[1.5]">
                                    Choose the data containers you want to combine into a single unified record.
                                </p>
                            </div>

                            {/* Table Container */}
                            <div className="px-6 pb-2">
                                <div className="max-h-[400px] overflow-y-auto rounded-xl border border-[#F3F4F6]">
                                    <table className="w-full text-left align-middle border-collapse text-nowrap mb-0">
                                        <thead className="sticky top-0 z-10 bg-[#F9FAFB] text-[#6B7280] uppercase tracking-[0.05em]">
                                            <tr>
                                                {/* Checkbox Column */}
                                                <th className="w-12 border-b border-[#E5E7EB] px-4 py-4 text-center">
                                                    <div className="flex items-center justify-center">
                                                        <input
                                                            type="checkbox"
                                                            className="form-check-input m-0 h-4 w-4 cursor-pointer rounded-[4px] border border-[#D1D5DB] shadow-none accent-[#111827]"
                                                            checked={selectedBoxIds.length === boxes.length && boxes.length > 0}
                                                            ref={(el) => {
                                                                if (el) { el.indeterminate = selectedBoxIds.length > 0 && selectedBoxIds.length < boxes.length; }
                                                            }}
                                                            onChange={handleSelectAll}
                                                        />
                                                    </div>
                                                </th>
                                                {/* Headers */}
                                                <th className="py-3 ps-2 border-b border-[#E5E7EB] text-[12px] font-semibold">BOX ID</th>
                                                <th className="py-3 border-b border-[#E5E7EB] text-[12px] font-semibold">CURRENT NAME</th>
                                                <th className="py-3 border-b border-[#E5E7EB] text-[12px] font-semibold">SUB NAME</th>
                                                <th className="py-3 border-b border-[#E5E7EB] text-[12px] font-semibold">FIELD TYPE</th>
                                                <th className="pe-6 py-3 border-b border-[#E5E7EB] text-[12px] font-semibold">GROUP</th>
                                            </tr>
                                        </thead>

                                        <tbody className="text-[0.875rem]">
                                            {boxes.map((box) => {
                                                const isSelected = selectedBoxIds.includes(box.id);
                                                return (
                                                    <tr
                                                        key={box.id}
                                                        onClick={() => handleToggleBox(box.id)}
                                                        className={`cursor-pointer transition-all duration-150 ease-in-out ${isSelected ? 'bg-[#F4F6FF]' : 'bg-white hover:bg-[#F4F6FF]'}`}
                                                    >
                                                        {/* Checkbox Cell */}
                                                        <td className="border-b border-[#F3F4F6] py-3 text-center" onClick={(e) => e.stopPropagation()}>
                                                            <div className="flex items-center justify-center">
                                                                <input
                                                                    type="checkbox"
                                                                    className="form-check-input m-0 h-4 w-4 cursor-pointer rounded-[4px] shadow-none"
                                                                    style={{ borderColor: isSelected ? '#111827' : '#D1D5DB', accentColor: '#111827' }}
                                                                    checked={isSelected}
                                                                    onChange={() => handleToggleBox(box.id)}
                                                                />
                                                            </div>
                                                        </td>

                                                        {/* Box ID  */}
                                                        <td className="border-b border-[#F3F4F6] py-3 ps-2 font-medium text-[#4B5563]">
                                                            {box.id.length > 10 ? box.id.substring(0, 10) + "..." : box.id}
                                                        </td>

                                                        {/* Current Name  */}
                                                        <td className="border-b border-[#F3F4F6] py-3 font-medium text-[#111827]">
                                                            {box.fieldName}
                                                        </td>

                                                        {/* Sub Name */}
                                                        <td className="border-b border-[#F3F4F6] py-3 font-medium text-[#6B7280]">
                                                            {box.subName || '—'}
                                                        </td>

                                                        {/* Field Type Badge */}
                                                        <td className="border-b border-[#F3F4F6] py-3 tracking-[0.03em]">
                                                            <span
                                                                className="inline-block rounded-md px-3 py-1 text-[0.75rem] font-semibold"
                                                                style={{
                                                                    color: box.fieldType?.includes('Form') ? '#CA8A04' : '#9333EA',
                                                                    backgroundColor: box.fieldType?.includes('Form') ? '#FEF9C3' : '#F3E8FF',
                                                                }}
                                                            >
                                                                {box.fieldType}
                                                            </span>
                                                        </td>

                                                        {/* Group / Is Merged */}
                                                        <td className="border-b border-[#F3F4F6] pe-6 py-3 text-[0.85rem] font-medium tracking-[1px] text-[#9CA3AF]">
                                                            {box?.isMerged ? <span className='px-2 py-1 rounded-lg bg-emerald-600 text-white'>Yes</span> : <span className='px-2 py-1 rounded-lg bg-slate-900 text-white'>No</span>}
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                            {/* Footer */}
                            <div className="bg-white px-6 py-4 rounded-b-[24px] flex items-center justify-between">
                                <div className="rounded-full bg-[#EEF2FF] px-4 py-1.5 text-[0.875rem] font-medium text-[#6B7280]">
                                    <strong className="font-bold text-[#3B82F6]">{selectedBoxIds.length}</strong> of {boxes.length} selected
                                </div>

                                <button
                                    type="button"
                                    onClick={handleProceedToStep2}
                                    className="cursor-pointer rounded-lg border-0 bg-[#3B82F6] px-4 py-2 text-[0.9rem] font-medium text-white transition-all duration-150 hover:bg-blue-600"
                                >
                                    Merge Selected
                                </button>
                            </div>
                        </>
                    )}

                    {/* STEP 2: CREATE MASTER RECORD */}
                    {step === 2 && (
                        <div className="relative bg-white p-6 rounded-[24px]">
                            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#4F46E5]">
                                <MdMergeType size={30} />
                            </div>

                            <h4 className="mb-2 text-[1.5rem] font-bold text-[#111827] tracking-[-0.01em]">
                                Create Group Record
                            </h4>
                            <p className="mb-4 text-[0.95rem] text-[#6B7280] leading-[1.2]">
                                Provide a canonical name for the new entity to establish a single source of truth across all related workflows.
                            </p>

                            {/* Master Name Input */}
                            <div className="mb-4">
                                <label className="mb-2 block text-[0.875rem] font-semibold text-[#111827]">
                                    Master/Group Name <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    className="w-full rounded-lg border border-[#D1D5DB] p-3 text-[0.95rem] text-[#111827] shadow-none outline-none focus:border-[#3B82F6]"
                                    placeholder="e.g., Global Data Systems Inc."
                                    value={masterName}
                                    onChange={(e) => setMasterName(e.target.value)}
                                    autoFocus
                                />
                            </div>

                            {/* Action Footer */}
                            <div className="mt-4 flex justify-end gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setStep(1)}
                                    className="cursor-pointer rounded-lg border-0 bg-[#F3F4F6] px-4 py-2 text-[0.9rem] font-medium text-[#374151] transition-all duration-150 hover:bg-slate-200"
                                >
                                    Back
                                </button>
                                <button
                                    type="button"
                                    onClick={handleFinalSubmit}
                                    className="cursor-pointer rounded-lg border-0 bg-[#3B82F6] px-4 py-2 text-[0.9rem] font-medium text-white transition-all duration-150 hover:bg-blue-600"
                                >
                                    Save Group Record
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default MergeModal;