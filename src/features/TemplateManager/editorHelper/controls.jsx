import { FiCopy } from "react-icons/fi";
import { LuHand } from "react-icons/lu";
import { FaRegSquarePlus } from "react-icons/fa6";
import { useDispatch, useSelector } from "react-redux";
import { setSkewPanel } from "../../../redux/reducers/skewSlice";
import { togglePanMode, isFormPanelOpen } from "../../../redux/reducers/tempControlSlice";
import { selectBox, deleteBox, copyBox } from "../../../redux/reducers/boxSlice";
import { AiOutlineDelete } from "react-icons/ai";
import { LiaObjectGroupSolid } from "react-icons/lia";
import { isMergePanelOpen } from "../../../redux/reducers/tempControlSlice";
import { toast } from "react-hot-toast";
import { Joyride } from "react-joyride";

const CustomTooltip = ({ index, size, step, backProps, primaryProps, skipProps, tooltipProps }) => (
  <div {...tooltipProps} className="rounded-[12px] border border-slate-200 bg-white p-5 font-[outfit] text-left w-[320px]">
    <div className="mb-4 text-sm font-medium text-slate-500">
      {index + 1}/{size}
    </div>
    {step.title && (
      <h3 className="mb-3 text-[18px] font-semibold text-slate-800">
        {step.title}
      </h3>
    )}
    <div className="mb-8 text-[15px] leading-relaxed text-slate-600">
      {step.content}
    </div>
    <div className="flex items-center justify-between">
      <button {...skipProps} className="cursor-pointer border-none bg-transparent p-0 text-[15px] font-medium text-slate-400 hover:text-slate-600">
        Skip
      </button>
      <div className="flex items-center gap-4">
        {index > 0 && (
          <button {...backProps} className="cursor-pointer border-none bg-transparent p-0 text-[15px] font-medium text-slate-600 hover:text-slate-800">
            Back
          </button>
        )}
        <button {...primaryProps} className="cursor-pointer rounded-md bg-blue-600 px-4 py-2 text-[15px] font-medium text-white hover:bg-blue-700">
          Next
        </button>
      </div>
    </div>
  </div>
);

const Controls = ({ tourSteps, runTour, handleTourCallback }) => {
  const dispatch = useDispatch();

  // Redux Selectors
  const skewPanel = useSelector((state) => state.skew.isPanelOpen);
  const isPanActive = useSelector((state) => state.tempControl?.isPanModeActive);
  const selectedBoxId = useSelector((state) => state.BoxData?.selectedBoxId);
  const isAddAreaActive = useSelector((state) => state.tempControl?.isFormPanelOpen);

  const handleAddNewBox = () => {
    dispatch(selectBox(null));
    dispatch(isFormPanelOpen(!isAddAreaActive));
  };

  const handleToggleSkewPanel = () => {
    dispatch(setSkewPanel());
  };

  const handleDuplicate = () => {
    if (!selectedBoxId) return;
    dispatch(copyBox(selectedBoxId));
  };

  const handleDeleteBox = () => {
    if (!selectedBoxId) {
      toast.warning("Select a box to delete");
      return;
    }
    dispatch(deleteBox(selectedBoxId));
    dispatch(selectBox(null));
  };

  return (
    <>
      <Joyride
        steps={tourSteps}
        run={runTour}
        continuous
        showProgress
        showSkipButton
        callback={handleTourCallback}
        scrollToFirstStep
        tooltipComponent={CustomTooltip}
      />

      <style>{`
        .custom-tooltip {
          position: relative;
        }

        .custom-tooltip::after {
          content: attr(data-tooltip);
          position: absolute;
          top: -45px;
          left: 50%;
          transform: translateX(-50%);
          background-color: #2460FB;
          color: #fff;
          padding: 6px 10px;
          border-radius: 8px;
          font-family: Outfit;
          letter-spacing: 0.5px;
          font-size: 13px;
          white-space: nowrap;
          pointer-events: none;
          z-index: 1000;
          opacity: 0;
          visibility: hidden;
          transition: opacity 0.2s ease, visibility 0.2s ease;
        }

        .custom-tooltip:hover::after {
          opacity: 1;
          visibility: visible;
        }
      `}</style>

      <div className="flex items-center" id="tour-body">
        {/* Skew Switch */}
        <div className="custom-tooltip flex items-center pr-6 border-r border-slate-200" data-tooltip="Skew Switch" id="tour-skew-btn">
          <span className="mr-3 text-[0.95rem] font-bold text-slate-900">
            Skew
          </span>

          <label htmlFor="skewSwitch" className="inline-flex items-center mb-0 cursor-pointer select-none">
            <div className={`relative h-[24px] w-[44px] rounded-full transition-colors duration-200 ease-in-out ${skewPanel ? "bg-[#2456E6]" : "bg-slate-200"}`}>
              <input
                id="skewSwitch"
                type="checkbox"
                className="sr-only absolute opacity-0 w-0 h-0"
                checked={Boolean(skewPanel)}
                onChange={handleToggleSkewPanel}
              />
              <span className={`absolute top-[2px] left-[2px] h-[20px] w-[20px] rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.2)] transition-transform duration-200 ease-in-out ${skewPanel ? "translate-x-[20px]" : "translate-x-0"}`} />
            </div>
          </label>
        </div>

        <div className="flex items-center pl-4 gap-4">
          <style>{`
            .control-btn {
              background: transparent; color: #64748b; border: none; padding: 6px 10px; border-radius: 6px; transition: all 0.2s ease; cursor: pointer; display: inline-flex; align-items: center; justify-content: center;
            }
            .control-btn:hover { background-color: #eff6ff !important; color: #2563eb !important; }
            .control-btn svg { pointer-events: none; }
            .control-btn.active { background-color: #2563eb !important; color: #ffffff !important; }
          `}</style>

          <button onClick={() => dispatch(togglePanMode())} type="button" id="tour-pan-btn" className={`control-btn custom-tooltip ${isPanActive ? "active" : ""}`} data-tooltip="Pan Tool">
            <LuHand size={22} />
          </button>

          <button onClick={handleAddNewBox} type="button" id="tour-add-btn" className={`control-btn custom-tooltip ${isAddAreaActive ? "active" : ""}`} data-tooltip="Add Area">
            <FaRegSquarePlus size={22} />
          </button>

          <button onClick={handleDuplicate} type="button" id="tour-duplicate-btn" disabled={!selectedBoxId} className="control-btn custom-tooltip" data-tooltip="Duplicate Selected Box" style={{ opacity: selectedBoxId ? 1 : 0.4, cursor: selectedBoxId ? "pointer" : "not-allowed" }} title={selectedBoxId ? "Duplicate Selected Box" : "Select a box to duplicate"}>
            <FiCopy size={22} />
          </button>

          <button onClick={handleDeleteBox} type="button" id="tour-delete-btn" disabled={!selectedBoxId} className="control-btn custom-tooltip" data-tooltip="Delete Box">
            <AiOutlineDelete size={22} />
          </button>

          <button onClick={() => dispatch(isMergePanelOpen())} type="button" id="tour-merge-btn" className="control-btn custom-tooltip" data-tooltip="Group Boxes">
            <LiaObjectGroupSolid size={24} />
          </button>
        </div>
      </div>
    </>
  );
};

export default Controls;