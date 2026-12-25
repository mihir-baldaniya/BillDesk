// Imports
import { Modal } from "react-bootstrap";
import { FiEdit2, FiTrash2 } from "react-icons/fi";
import "../../../shared/styles/ConfirmModal.css";
function ItemConfirmModal({
  show,
  action,
  saving,
  error,
  onClose,
  onConfirm,
}) {
  // Confirmation Type
  const isDelete = action === "delete";

  // Confirmation Content
  const title = isDelete ? "Confirm Delete" : "Confirm Update";

  const message = isDelete
    ? "Are you sure you want to delete this item?"
    : "Are you sure you want to update this item?";

  const buttonText = isDelete ? "Yes, Delete" : "Yes, Update";

  const savingText = isDelete ? "Deleting..." : "Updating...";

  // Frontend UI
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
        aria-labelledby="item-confirm-title"
        aria-describedby="item-confirm-message"
      >
        <Modal.Body>
          {/* Confirmation Icon */}
          <div className="item-confirm-icon">
            {isDelete ? (
              <FiTrash2 size={25} />
            ) : (
              <FiEdit2 size={25} />
            )}
          </div>

          {/* Confirmation Heading */}
          <h3 id="item-confirm-title" className="item-confirm-title">
            {title}
          </h3>

          {/* Confirmation Message */}
          <p id="item-confirm-message" className="item-confirm-message">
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
              {saving ? savingText : buttonText}
            </button>
          </div>
        </Modal.Body>
      </Modal>
    </>
  );
}

export default ItemConfirmModal;