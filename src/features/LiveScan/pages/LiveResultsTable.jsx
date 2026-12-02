import { useState } from "react";
import Pagination from "../../../components/common/Pagination";

const PAGE_SIZE = 10; // rows per page


function LiveResultsTable({ selectedRow = null, handleRowViewClick, liveData }) {
  const [page, setPage] = useState(1);

  // Pagination (client side). liveData keeps growing while scanning, so clamp the page.
  const totalPages = Math.max(1, Math.ceil(liveData.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const first = (currentPage - 1) * PAGE_SIZE;
  const pageRows = liveData.slice(first, first + PAGE_SIZE);

  const renderBadge = (Status) => {
    const normalizedStatus = Status;

    if (normalizedStatus === 'True' || normalizedStatus === 'success') {
      return <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700">Successful</span>;
    } else if (normalizedStatus === 'needs review' || normalizedStatus === 'review') {
      return <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-700">Needs Review</span>;
    } else {
      return <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-rose-50 text-rose-700">Failed</span>;
    }
  };

  const filterFileName = (fileName) => {
    if (!fileName) return "";
    return fileName.split("/").pop();
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
      {/* CARD HEADER */}
      <div className="flex flex-col md:flex-row justify-between md:items-center mb-6">
        <div className="flex items-center mb-2 md:mb-0 gap-3">
          <h3 className="text-xl font-bold text-gray-900 mb-0">Live Results</h3>
          <span className="bg-gray-100 text-gray-600 text-xs px-3 py-1 rounded-full font-medium">
            Showing latest {liveData.length} results
          </span>
        </div>
        <div>
          <a href="#viewall" className="text-blue-600 hover:text-blue-700 font-semibold text-sm transition-colors" onClick={(e) => e.preventDefault()}>
            View All Results
          </a>
        </div>
      </div>

      {/* DATA TABLE */}
      <div className="overflow-x-auto rounded-xl border border-gray-100" style={{ maxHeight: '450px', overflowY: 'auto', scrollbarWidth: "none" }}>
        <table className="w-full text-left border-collapse">
          <thead className="bg-slate-50 sticky top-0 z-10 text-gray-500 uppercase text-xs font-semibold tracking-wider">
            <tr>
              <th className="py-3.5 px-4" style={{ width: '80px' }}>Sr.</th>
              <th className="py-3.5 px-4">File Name</th>
              <th className="py-3.5 px-4">Status</th>
              <th className="py-3.5 px-4">Live Time</th>
              <th className="py-3.5 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 text-sm">
            {liveData.length > 0 ? (
              pageRows.map((row, index) => {
                const isSelected = selectedRow && selectedRow.id === row.id;

                return (
                  <tr key={row.id || index}
                    className={`transition-colors hover:bg-gray-50/60 ${isSelected ? 'bg-blue-50/50' : 'bg-white'}`}
                  >
                    <td className="py-4 px-4 font-medium text-gray-500">#{row.Sr}</td>
                    <td className="py-4 px-4 font-semibold text-gray-900 max-w-60 truncate" title={row.FileName}>
                      {filterFileName(row.FileName)}
                    </td>
                    <td className="py-4 px-4">{renderBadge(row.Status)}</td>
                    <td className="py-4 px-4 text-gray-600">{row.LiveTime?.split(" ").slice(1).join(" ")}</td>
                    <td className="py-4 px-4 text-right">
                      <button
                        type="button"
                        className="px-5 py-1 rounded-md text-xs font-semibold bg-white text-blue-600 border border-blue-600 hover:bg-blue-50 transition-colors"
                        onClick={() => handleRowViewClick(row)}>
                        View
                      </button>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan="5" className="text-center text-gray-400 py-8">
                  No sheets found matching search criteria.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* PAGINATION */}
      {liveData.length > 0 && (
        <div className="mt-4 flex flex-col items-center justify-between gap-3 sm:flex-row">
          {/* <span className="text-xs text-gray-500">
            Showing {first + 1}-{first + pageRows.length} of {liveData.length} results
          </span> */}
          {totalPages > 1 && (
            <Pagination totalPages={totalPages} currentPage={currentPage} onPageChange={setPage} className="my-0" />
          )}
        </div>
      )}
    </div>
  );
}

export default LiveResultsTable;