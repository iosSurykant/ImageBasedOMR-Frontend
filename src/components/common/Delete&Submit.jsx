import { useEffect } from "react";
import { IoWarningOutline } from "react-icons/io5";
import { BiLoaderAlt } from "react-icons/bi";
import { FiLogOut } from "react-icons/fi";

function DeleteModal({
    isOpen,
    onClose,
    onConfirm,
    title = "Are you sure?",
    description = "This action cannot be undone.",
    itemName,
    isLoading = false,
    confirmText = "Yes, delete it!",
    cancelText = "Cancel",
}) {
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === "Escape" && isOpen && !isLoading) {
                onClose();
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [isOpen, isLoading, onClose]);

    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/40 backdrop-blur-sm"
            onClick={(e) => { if (e.target === e.currentTarget && !isLoading) onClose() }}
        >
            <div className="bg-white w-full max-w-md rounded-2xl shadow-xl border border-slate-100 p-6 transform transition-all">
                <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-full bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                        <IoWarningOutline size={22} />
                    </div>

                    <div className="flex-1">
                        <h3 className="text-base font-semibold text-slate-900 mb-1">
                            {title}
                        </h3>
                        <p className="text-sm text-slate-500 leading-relaxed">
                            {description}{" "}
                            {itemName && (
                                <span className="font-semibold text-slate-800 break-all">
                                    &quot;{itemName}&quot;
                                </span>
                            )}
                        </p>
                    </div>
                </div>

                <div className="mt-6 flex items-center justify-end gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isLoading}
                        className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-medium text-sm transition-colors disabled:opacity-50 cursor-pointer"
                    >
                        {cancelText}
                    </button>

                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={isLoading}
                        className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-medium text-sm transition-colors flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                    >
                        {isLoading && <BiLoaderAlt className="w-4 h-4 animate-spin" size={16} />}
                        {isLoading ? "Deleting..." : confirmText}
                    </button>
                </div>
            </div>
        </div>
    );
}

function LogoutModal({
    isOpen,
    onClose,
    onConfirm,
    // userEmail = "",
    isLoading = false,
    title = "Sign out of account?",
    confirmText = "Log Out",
    cancelText = "Cancel",
}) {
    // Handle Escape key press to close modal
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === "Escape" && isOpen && !isLoading) {
                onClose();
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [isOpen, isLoading, onClose]);

    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/40 backdrop-blur-xs font-outfit"
            onClick={(e) => {
                if (e.target === e.currentTarget && !isLoading) onClose();
            }}
        >
            {/* Modal Box matching Delete Modal Structure */}
            <div className="bg-white w-full max-w-md rounded-2xl shadow-xl border border-gray-100 p-6 transform transition-all animate-scale-up">
                <div className="flex items-start gap-4">
                    {/* Red Alert/Logout Icon Badge */}
                    <div className="w-10 h-10 rounded-full bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                        <FiLogOut size={20} />
                    </div>

                    {/* Text Content */}
                    <div className="flex-1">
                        <h3 className="text-base font-semibold text-[#1a1d29] mb-1">
                            {title}
                        </h3>
                        <p className="text-sm text-gray-500 leading-relaxed">
                            Are you sure you want to log out ?
                            {/* <span className="font-medium text-[#1a1d29]">{userEmail}</span>? */}
                        </p>
                    </div>
                </div>

                {/* Action Buttons */}
                <div className="mt-6 flex items-center justify-end gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isLoading}
                        className="px-4 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 font-medium text-sm transition-colors cursor-pointer disabled:opacity-50"
                    >
                        {cancelText}
                    </button>

                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={isLoading}
                        className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white font-medium text-sm transition-colors cursor-pointer inline-flex items-center gap-2 disabled:opacity-50"
                    >
                        {isLoading ? (
                            <BiLoaderAlt className="animate-spin" size={18} />
                        ) : (
                            <FiLogOut size={16} />
                        )}
                        <span>{isLoading ? "Signing out..." : confirmText}</span>
                    </button>
                </div>
            </div>
        </div>
    );
}

export { DeleteModal, LogoutModal }