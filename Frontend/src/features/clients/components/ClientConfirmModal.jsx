import { Modal } from "react-bootstrap";
import { FiEdit2, FiTrash2 } from "react-icons/fi";

import "../../../shared/styles/ConfirmModal.css";
function ClientConfirmModal({
  show,
  action,
  saving,
  error,
  onClose,
  onConfirm,
}) {
  // Confirmation Mode
  const isDelete = action === "delete";

  const title = isDelete ? "Confirm Delete" : "Confirm Update";

  const message = isDelete
    ? "Are you sure you want to delete this client?"
    : "Are you sure you want to update this client?";

  const buttonText = isDelete ? "Yes, Delete" : "Yes, Update";

  return (
    <>
      <Modal
        show={show}
        onHide={onClose}
        centered
        animation={false}
        backdrop={saving ? "static" : true}
        keyboard={!saving}
        className="item-action-confirm-modal"
        aria-labelledby="client-confirm-title"
      >
        <Modal.Body>
          {/* Confirmation Icon */}
          <div className="item-confirm-icon">
            {isDelete ? (
              <FiTrash2 size={24} />
            ) : (
              <FiEdit2 size={24} />
            )}
          </div>

          {/* Confirmation Message */}
          <h2
            id="client-confirm-title"
            className="item-confirm-title"
          >
            {title}
          </h2>

          <p className="item-confirm-message">
            {message}
          </p>

          {/* Error Message */}
          {error && (
            <div className="item-confirm-error" role="alert">
              {error}
            </div>
          )}

          {/* Action Buttons */}
          <div className="item-confirm-actions">
            <button
              type="button"
              className="item-confirm-cancel-btn"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </button>

            <button
              type="button"
              className="item-confirm-yes-btn"
              onClick={onConfirm}
              disabled={saving}
            >
              {saving ? "Please wait..." : buttonText}
            </button>
          </div>
        </Modal.Body>
      </Modal>
    </>
  );
}

export default ClientConfirmModal;