import { FiChevronLeft, FiChevronRight } from "react-icons/fi";
import "../../../shared/styles/Pagination.css";
function ItemPagination({ pagination, onPageChange, loading }) {
  const { currentPage, totalPages, totalItems, limit } = pagination;

  // Calculate Visible Item Range
  const firstItem = totalItems === 0 ? 0 : (currentPage - 1) * limit + 1;

  const lastItem = Math.min(currentPage * limit, totalItems);

  // Generate Visible Page Numbers
  const startPage = Math.max(1, Math.min(currentPage - 2, totalPages - 4));

  const endPage = Math.min(totalPages, startPage + 4);

  const pageNumbers = [];

  for (let page = startPage; page <= endPage; page++) {
    pageNumbers.push(page);
  }

  return (
    <>
      {totalItems > 0 && (
        <div className="item-pagination">
          <p className="item-pagination-info">
            Showing {firstItem}–{lastItem} of {totalItems} items
          </p>

          {totalPages > 1 && (
            <nav
              className="item-pagination-buttons"
              aria-label="Item pagination"
            >
              {/* Previous Page */}
              <button
                type="button"
                className="item-page-btn"
                onClick={() => onPageChange(currentPage - 1)}
                disabled={currentPage === 1 || loading}
                aria-label="Previous page"
              >
                <FiChevronLeft size={18} />
              </button>

              {/* Page Numbers */}
              {pageNumbers.map((page) => (
                <button
                  key={page}
                  type="button"
                  className={`item-page-btn ${
                    currentPage === page ? "active" : ""
                  }`}
                  onClick={() => onPageChange(page)}
                  disabled={loading}
                  aria-current={currentPage === page ? "page" : undefined}
                >
                  {page}
                </button>
              ))}

              {/* Next Page */}
              <button
                type="button"
                className="item-page-btn"
                onClick={() => onPageChange(currentPage + 1)}
                disabled={currentPage === totalPages || loading}
                aria-label="Next page"
              >
                <FiChevronRight size={18} />
              </button>
            </nav>
          )}

          <span className="item-pagination-count">
            Page {currentPage} of {totalPages}
          </span>
        </div>
      )}
    </>
  );
}

export default ItemPagination;
