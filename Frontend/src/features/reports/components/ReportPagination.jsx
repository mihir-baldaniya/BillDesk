import { FiChevronLeft, FiChevronRight } from "react-icons/fi";

function ReportPagination({
  pagination,
  onPageChange,
  disabled = false,
}) {
  if (!pagination) return null;

  const { page, totalPages, total } = pagination;

  if (totalPages <= 1) return null;

  return (
    <div className="report-pagination">
      {/* Total Records */}
      <span className="report-pagination-total">
        Total Records: {total}
      </span>

      {/* Pagination Controls */}
      <div className="report-pagination-actions">
        <button
          type="button"
          disabled={disabled || page === 1}
          onClick={() => onPageChange(page - 1)}
        >
          <FiChevronLeft />
          Previous
        </button>

        <span>
          Page {page} of {totalPages}
        </span>

        <button
          type="button"
          disabled={disabled || page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next
          <FiChevronRight />
        </button>
      </div>
    </div>
  );
}

export default ReportPagination;