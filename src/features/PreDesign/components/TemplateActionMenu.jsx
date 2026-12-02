import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { HiOutlineDotsVertical } from "react-icons/hi";
import { FiEdit2, FiEye, FiDownload } from "react-icons/fi";
import { RiDeleteBin6Line } from "react-icons/ri";
import { focusRing } from "../pdUi";

const MENU_W = 160;
const MENU_H = 176;

const item = `flex w-full cursor-pointer items-center gap-3 border-none bg-transparent px-4 py-2.5 text-left text-sm font-medium transition-colors ${focusRing}`;

const TemplateActionMenu = ({ onView, onEdit, onDelete, onDownload }) => {
  const [coords, setCoords] = useState(null);
  const btnRef = useRef(null);
  const menuRef = useRef(null);
  const close = useCallback(() => setCoords(null), []);

  // Close on any press outside this menu (including another row's ⋮ button),
  // so two menus can never be open together.
  useEffect(() => {
    if (!coords) return undefined;
    const onPointerDown = (e) => {
      if (btnRef.current?.contains(e.target) || menuRef.current?.contains(e.target)) return;
      close();
    };
    const onKey = (e) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [coords, close]);

  const toggle = (e) => {
    if (coords) {
      close();
      return;
    }
    const r = e.currentTarget.getBoundingClientRect();
    const opensAbove = window.innerHeight - r.bottom < MENU_H;
    setCoords({
      top: opensAbove ? r.top - MENU_H - 4 : r.bottom + 4,
      left: Math.max(8, r.right - MENU_W),
    });
  };

  const run = (fn) => () => {
    close();
    fn();
  };

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        aria-label="Template actions"
        aria-haspopup="menu"
        aria-expanded={Boolean(coords)}
        onClick={toggle}
        className={`grid size-9 cursor-pointer place-items-center rounded-lg border-none bg-transparent text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 ${coords ? "!bg-slate-100 !text-slate-800" : ""} ${focusRing}`}
      >
        <HiOutlineDotsVertical size={20} />
      </button>

      {coords &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            style={{ top: coords.top, left: coords.left, width: MENU_W }}
            className="fixed z-[10000] overflow-hidden rounded-xl border border-slate-200 bg-white py-1 font-['outfit'] shadow-xl shadow-slate-900/10"
          >
            <button type="button" role="menuitem" className={`${item} text-slate-800 hover:bg-slate-50`} onClick={run(onView)}>
              <FiEye size={16} /> View
            </button>
            {onDownload && (
              <button type="button" role="menuitem" className={`${item} text-slate-800 hover:bg-slate-50`} onClick={run(onDownload)}>
                <FiDownload size={16} /> Download
              </button>
            )}
            {onEdit && (
              <button type="button" role="menuitem" className={`${item} text-slate-800 hover:bg-slate-50`} onClick={run(onEdit)}>
              <FiEdit2 size={16} /> Edit
            </button>
            )}
            {onDelete && (
              <>
              <div className="mx-3 border-t border-slate-100" />
            <button type="button" role="menuitem" className={`${item} text-rose-600 hover:bg-rose-50`} onClick={run(onDelete)}>
              <RiDeleteBin6Line size={16} /> Delete
            </button>
              </>
            )}
          </div>,
          document.body
        )}
    </>
  );
};

export default TemplateActionMenu;