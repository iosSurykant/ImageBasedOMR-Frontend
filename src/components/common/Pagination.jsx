
import { IoIosArrowBack, IoIosArrowForward } from "react-icons/io";

const Pagination = ({
  currentPage = 1,
  totalPages = null,
  onPageChange = () => { },
  totalItems = null,
  pageSize = null,
  siblingCount = 1,
  className = "",
}) => {
  const total =
    totalPages ??
    (totalItems && pageSize ? Math.ceil(totalItems / pageSize) : 1);

  if (total <= 0) return null;

  // Page range generator
  const getPages = () => {
    if (total <= 5 + siblingCount) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }

    const left = Math.max(currentPage - siblingCount, 1);
    const right = Math.min(currentPage + siblingCount, total);
    const showLeft = left > 2;
    const showRight = right < total - 1;

    if (!showLeft && showRight) {
      return [...Array.from({ length: 3 + 2 * siblingCount }, (_, i) => i + 1), "...", total,];
    }

    if (showLeft && !showRight) {
      return [1, "...", ...Array.from({ length: 3 + 2 * siblingCount }, (_, i) => total - (3 + 2 * siblingCount) + i + 1),];
    }

    return [1, "...", ...Array.from({ length: right - left + 1 }, (_, i) => left + i), "...", total,];
  };

  const numberButtonClass =
    "inline-flex h-[35px] w-[35px] shrink-0 items-center cursor-pointer justify-center rounded-[10px] text-[15px] font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2";

  const actionButtonClass =
    "inline-flex shrink-0 items-center cursor-pointer justify-center gap-2 rounded-lg px-1 py-1.5 text-sm font-medium text-slate-800 transition-colors hover:text-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <div className={`my-3 flex w-full items-center justify-end ${className}`} >
      <div className="flex max-w-full select-none items-center gap-1 sm:gap-3">
        {/* Previous Button */}
        <button
          type="button"
          disabled={currentPage === 1}
          onClick={() => onPageChange(currentPage - 1)}
          className={actionButtonClass}
        >
          <IoIosArrowBack className="shrink-0" />
          <span>Prev</span>
        </button>

        {/* Page Numbers */}
        {getPages().map((page, idx) =>
          page === "..." ? (
            <span
              key={`dots-${idx}`}
              className={`${numberButtonClass} cursor-default text-slate-500`}
              aria-hidden="true"
            >
              …
            </span>
          ) : (
            <button
              key={page}
              type="button"
              aria-label={`Go to page ${page}`}
              aria-current={page === currentPage ? "page" : undefined}
              onClick={() => onPageChange(page)}
              className={`${numberButtonClass} ${page === currentPage
                  ? "bg-blue-600 font-semibold text-white shadow-[0_4px_12px_rgba(37,99,235,0.25)]"
                  : "bg-transparent text-[#1e2b4f] hover:bg-slate-100"
                }`}
            >
              {page}
            </button>
          )
        )}

        {/* Next Button */}
        <button
          type="button"
          disabled={currentPage === total}
          onClick={() => onPageChange(currentPage + 1)}
          className={actionButtonClass}
        >
          <span>Next</span>
          <IoIosArrowForward className="shrink-0" />
        </button>
      </div>
    </div>
  );
};

export default Pagination;
