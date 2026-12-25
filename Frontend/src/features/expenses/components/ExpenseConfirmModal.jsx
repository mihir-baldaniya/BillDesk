import { Modal } from "react-bootstrap";
import { FiEdit2, FiTrash2 } from "react-icons/fi";

import "../../../shared/styles/ConfirmModal.css";

function ExpenseConfirmModal({
  show,
  action,
  saving = false,
  error = "",
  onClose,
  onConfirm,
}) {
  // Default Update Confirmation
  let title = "Confirm Update";
  let message = "Are you sure you want to update this expense?";
  let buttonText = "Yes, Update";
  let ActionIcon = FiEdit2;

  // Set Delete Confirmation Information
  if (action === "delete") {
    title = "Confirm Delete";
    message = "Are you sure you want to delete this expense?";
    buttonText = "Yes, Delete";
    ActionIcon = FiTrash2;
  }

  // Change Button Text While Processing
  if (saving) {
    buttonText = "Please wait...";
  }

  // Prevent Closing While Processing
  function handleClose() {
    if (saving) {
      return;
    }

    onClose();
  }

  // Confirm Update or Delete
  function handleConfirm() {
    if (saving) {
      return;
    }

    onConfirm();
  }

  return (
    <>
      <Modal
        show={show}
        onHide={handleClose}
        centered
        backdrop="static"
        keyboard={saving === false}
        className="item-action-confirm-modal"
        aria-labelledby="expense-confirm-title"
        aria-describedby="expense-confirm-message"
      >
        <Modal.Body>
          {/* Confirmation Icon */}
          <div className="item-confirm-icon">
            <ActionIcon size={22} />
          </div>

          {/* Confirmation Message */}
          <h2 id="expense-confirm-title" className="item-confirm-title">
            {title}
          </h2>

          <p id="expense-confirm-message" className="item-confirm-message">
            {message}
          </p>

          {/* Error Message */}
          {error && (
            <div className="item-confirm-error" role="alert">
              {error}
            </div>
          )}

          {/* Confirmation Actions */}
          <div className="item-confirm-actions">
            <button
              type="button"
              className="item-confirm-cancel-btn"
              onClick={handleClose}
              disabled={saving}
            >
              Cancel
            </button>

            <button
              type="button"
              className="item-confirm-yes-btn"
              onClick={handleConfirm}
              disabled={saving}
            >
              {buttonText}
            </button>
          </div>
        </Modal.Body>
      </Modal>
    </>
  );
}

export default ExpenseConfirmModal;
