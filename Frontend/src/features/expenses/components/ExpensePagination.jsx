import { FiChevronLeft, FiChevronRight } from "react-icons/fi";

import "../../../shared/styles/Pagination.css";

function ExpensePagination({
  pagination,
  onPageChange,
  loading = false,
}) {
  // Get Pagination Information
  const {
    currentPage,
    limit,
    totalItems,
    totalPages,
  } = pagination;

  // Hide Pagination When No Expenses Exist
  if (totalItems === 0) {
    return null;
  }

  // Calculate Displayed Record Range
  const startItem = (currentPage - 1) * limit + 1;

  const endItem = Math.min(
    currentPage * limit,
    totalItems,
  );

  // Calculate Visible Page Numbers
  let firstPage = Math.max(1, currentPage - 2);

  const lastPage = Math.min(totalPages, firstPage + 4);

  firstPage = Math.max(1, lastPage - 4);

  const pageNumbers = [];

  for (let page = firstPage; page <= lastPage; page++) {
    pageNumbers.push(page);
  }

  // Disable Navigation While Loading
  let disablePrevious = loading;
  let disableNext = loading;

  // Disable Previous Button on First Page
  if (currentPage === 1) {
    disablePrevious = true;
  }

  // Disable Next Button on Last Page
  if (currentPage === totalPages) {
    disableNext = true;
  }

  // Open Previous Page
  function handlePrevious() {
    if (currentPage > 1) {
      onPageChange(currentPage - 1);
    }
  }

  // Open Next Page
  function handleNext() {
    if (currentPage < totalPages) {
      onPageChange(currentPage + 1);
    }
  }

  return (
    <>
      <nav
        className="item-pagination"
        aria-label="Expense pagination"
      >
        {/* Displayed Records */}
        <div className="item-pagination-info">
          Showing {startItem}–{endItem} of {totalItems} expenses
        </div>

        {/* Pagination Buttons */}
        <div className="item-pagination-buttons">
          {/* Previous Page */}
          <button
            type="button"
            className="item-page-btn"
            onClick={handlePrevious}
            disabled={disablePrevious}
            aria-label="Previous page"
          >
            <FiChevronLeft size={16} />
          </button>

          {/* Page Numbers */}
          {pageNumbers.map((page) => (
            <button
              key={page}
              type="button"
              className={
                page === currentPage
                  ? "item-page-btn active"
                  : "item-page-btn"
              }
              onClick={() => onPageChange(page)}
              disabled={loading}
              aria-current={
                page === currentPage ? "page" : undefined
              }
              aria-label={`Page ${page}`}
            >
              {page}
            </button>
          ))}

          {/* Next Page */}
          <button
            type="button"
            className="item-page-btn"
            onClick={handleNext}
            disabled={disableNext}
            aria-label="Next page"
          >
            <FiChevronRight size={16} />
          </button>
        </div>

        {/* Current Page Information */}
        <div className="item-pagination-count">
          Page {currentPage} of {totalPages}
        </div>
      </nav>
    </>
  );
}

export default ExpensePagination;