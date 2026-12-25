import { FiChevronLeft, FiChevronRight } from "react-icons/fi";

import "../../../shared/styles/Pagination.css";
function ClientPagination({ pagination, onPageChange, loading }) {
  // Pagination Information
  const { currentPage, limit, totalItems, totalPages } = pagination;

  // Calculate Visible Records
  const firstItem = totalItems === 0
    ? 0
    : (currentPage - 1) * limit + 1;

  const lastItem = Math.min(currentPage * limit, totalItems);

  // Calculate Visible Page Numbers
  const startPage = Math.max(
    1,
    Math.min(currentPage - 2, totalPages - 4),
  );

  const pageNumbers = Array.from(
    { length: Math.min(5, totalPages) },
    (_, index) => startPage + index,
  );

  return (
    <>
      <div className="item-pagination">
        {/* Records Information */}
        <div className="item-pagination-info">
          Showing {firstItem}–{lastItem} of {totalItems} clients
        </div>

        {/* Pagination Buttons */}
        <nav
          className="item-pagination-buttons"
          aria-label="Client pagination"
        >
          <button
            type="button"
            className="item-page-btn"
            onClick={() => onPageChange(currentPage - 1)}
            disabled={loading || currentPage === 1}
            aria-label="Previous page"
          >
            <FiChevronLeft size={16} />
          </button>

          {pageNumbers.map((page) => (
            <button
              type="button"
              key={page}
              className={`item-page-btn ${
                currentPage === page ? "active" : ""
              }`}
              onClick={() => onPageChange(page)}
              disabled={loading}
              aria-label={`Page ${page}`}
              aria-current={currentPage === page ? "page" : undefined}
            >
              {page}
            </button>
          ))}

          <button
            type="button"
            className="item-page-btn"
            onClick={() => onPageChange(currentPage + 1)}
            disabled={loading || currentPage >= totalPages}
            aria-label="Next page"
          >
            <FiChevronRight size={16} />
          </button>
        </nav>

        {/* Page Information */}
        <div className="item-pagination-count">
          Page {currentPage} of {totalPages}
        </div>
      </div>
    </>
  );
}

export default ClientPagination;