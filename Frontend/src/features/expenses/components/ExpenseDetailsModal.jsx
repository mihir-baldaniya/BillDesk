// Imports
import { Modal } from "react-bootstrap";
import { FiX, FiEdit2, FiTrash2 } from "react-icons/fi";
// Currency Context
import { useCurrency } from "../../../app/providers/CurrencyProvider";
// Utilities
import { formatExpenseDate } from "../utils/expenseFormat";
// Styles
import "../../../shared/styles/DetailsModal.css";
// Expense Details Modal
function ExpenseDetailsModal({
  show,
  expense = null,
  onClose,
  onUpdate,
  onDelete,
}) {
  // Global Currency Information
  const {
    displayCurrency,
    rates,
    formatAmount,
    formatOriginalAmount,
  } = useCurrency();
  if (!expense) return null;
  // Original Expense Information
  const currency = expense.currency;
  const amount = expense.amount;
  const validAmount = Number.isSafeInteger(amount) && Boolean(currency);
  const originalAmount = validAmount
    ? formatOriginalAmount(amount, currency)
    : "—";
  const date = formatExpenseDate(expense.expenseDate);
  const note = expense.note?.trim() || "No additional information";
  // Check Currency Conversion
  const rate = rates[currency];
  const showConvertedAmount =
    validAmount &&
    displayCurrency &&
    displayCurrency !== currency &&
    Number.isFinite(rate) &&
    rate > 0;
  // Frontend UI
  return (
    <>
      <Modal
        show={show}
        onHide={onClose}
        centered
        className="item-details-modal"
        aria-labelledby="expense-details-title"
      >
        <Modal.Body>
          {/* Modal Header */}
          <div className="item-details-header">
            <h2 id="expense-details-title">Expense Details</h2>
            <button
              type="button"
              className="item-details-close-btn"
              onClick={onClose}
              aria-label="Close expense details"
            >
              <FiX size={20} aria-hidden="true" />
            </button>
          </div>
          {/* Expense Heading */}
          <div className="item-details-heading">
            <h2>{expense.title}</h2>
          </div>
          {/* Expense Information */}
          <div className="item-details-info">
            <div className="item-details-row">
              <span>Original Amount</span>
              <strong>{originalAmount}</strong>
            </div>
            {/* Converted Amount */}
            {showConvertedAmount && (
              <div className="item-details-row">
                <span>Converted Amount</span>
                <strong>{formatAmount(amount, currency)}</strong>
              </div>
            )}
            <div className="item-details-row">
              <span>Category</span>
              <strong>{expense.category}</strong>
            </div>
            <div className="item-details-row">
              <span>Expense Date</span>
              <strong>{date}</strong>
            </div>
            <div className="item-details-row">
              <span>Payment Method</span>
              <strong>{expense.paymentMethod}</strong>
            </div>
            <div className="item-details-row">
              <span>Original Currency</span>
              <strong>{currency || "—"}</strong>
            </div>
          </div>
          {/* Expense Note */}
          <div className="item-details-description">
            <h3>Note</h3>
            <p>{note}</p>
          </div>
          {/* Update and Delete Actions */}
          <div className="item-details-actions">
            <button
              type="button"
              className="item-details-update-btn"
              onClick={() => onUpdate(expense)}
              title="Update Expense"
              aria-label="Update expense"
            >
              <FiEdit2 size={18} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="item-details-delete-btn"
              onClick={() => onDelete(expense)}
              title="Delete Expense"
              aria-label="Delete expense"
            >
              <FiTrash2 size={18} aria-hidden="true" />
            </button>
          </div>
        </Modal.Body>
      </Modal>
    </>
  );
}
export default ExpenseDetailsModal;