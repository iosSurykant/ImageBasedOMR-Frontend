import { useDispatch, useSelector } from "react-redux";
import { setSkewPanel, toggleCornerSelection, resetSkewSelections } from "../../../redux/reducers/skewSlice";
import { LuCheck } from "react-icons/lu";
import { RxCross2 } from "react-icons/rx";

const Skews = () => {
    const dispatch = useDispatch();
    const skewData = useSelector((state) => state.skew.skewData);
    const skewPanel = useSelector((state) => state.skew.isPanelOpen);

    const options = Object.keys(skewData);

    const handleSelect = (option) => {
        dispatch(toggleCornerSelection(option));
    };

    const handleSetSkewPanel = (value) => {
        dispatch(setSkewPanel(value));
    };

    const handleReset = () => {
        dispatch(resetSkewSelections());
    };

    return (
        <div className="flex items-center justify-center">
            <div className="w-[240px] rounded-[12px] bg-white px-3 py-3 shadow-lg border border-slate-100">
                {/* Header */}
                <div className="mb-3 flex items-center justify-between">
                    <h5 className="m-0 text-[#4a5568] font-semibold text-lg">
                        Selection
                    </h5>
                    <button
                        type="button"
                        onClick={() => handleSetSkewPanel(!skewPanel)}
                        className="outline-none shadow-none px-2 py-1 rounded-lg border-0 bg-transparent cursor-pointer hover:bg-[#FFE5E5] transition-colors"
                    >
                        <RxCross2 size={18} />
                    </button>
                </div>

                {/* List Options Box */}
                <div className="mb-2 rounded p-3 bg-[#f0f6ff]">
                    {options.map((option, index) => {
                        const isSelected = skewData[option]?.selected;
                        return (
                            <div
                                key={index}
                                onClick={() => handleSelect(option)}
                                className={`flex items-center py-1 px-1 rounded-[22px] cursor-pointer transition-colors duration-200 ease-in-out ${
                                    index !== options.length - 1 ? 'mb-2' : ''
                                }`}
                                style={{
                                    color: '#0BAA33',
                                    fontWeight: '600',
                                    backgroundColor: isSelected ? '#e0f0e3' : 'transparent',
                                }}
                            >
                                <span className={`mx-2 font-medium flex items-center ${isSelected ? 'opacity-100' : 'opacity-0'}`}>
                                    <LuCheck size={18} />
                                </span>
                                <span>{option}</span>
                            </div>
                        );
                    })}
                </div>

                {/* Reset Button */}
                <div>
                    <button
                        type="button"
                        onClick={handleReset}
                        className="rounded border-0 bg-transparent px-2 py-1 text-base text-blue-600 no-underline shadow-none outline-none cursor-pointer hover:bg-[#f0f6ff] transition-colors"
                    >
                        Reset
                    </button>
                </div>
            </div>
        </div>
    );
};

export default Skews;