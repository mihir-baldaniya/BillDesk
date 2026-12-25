import { Modal } from "react-bootstrap";
import { FiX, FiEdit2, FiTrash2 } from "react-icons/fi";

import { formatExpenseAmount, formatExpenseDate } from "../utils/expenseFormat";

import "../../../shared/styles/DetailsModal.css";

function ExpenseDetailsModal({
  show,
  expense = null,
  onClose,
  onUpdate,
  onDelete,
}) {
  // Check Selected Expense
  if (expense === null) {
    return null;
  }

  // Format Expense Information
  const amount = formatExpenseAmount(expense.amount, expense.currency);

  const date = formatExpenseDate(expense.expenseDate);

  // Display Default Text When Note is Empty
  let note = expense.note ?? "";

  if (note.trim() === "") {
    note = "No additional information";
  }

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
              <FiX size={20} />
            </button>
          </div>

          {/* Expense Heading */}
          <div className="item-details-heading">
            <h2>{expense.title}</h2>
          </div>

          {/* Expense Information */}
          <div className="item-details-info">
            <div className="item-details-row">
              <span>Amount</span>
              <strong>{amount}</strong>
            </div>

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
              <span>Currency</span>
              <strong>{expense.currency}</strong>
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
              <FiEdit2 size={18} />
            </button>

            <button
              type="button"
              className="item-details-delete-btn"
              onClick={() => onDelete(expense)}
              title="Delete Expense"
              aria-label="Delete expense"
            >
              <FiTrash2 size={18} />
            </button>
          </div>
        </Modal.Body>
      </Modal>
    </>
  );
}

export default ExpenseDetailsModal;
