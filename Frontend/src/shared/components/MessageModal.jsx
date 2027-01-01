// Imports
import { useId } from "react";
import { Modal } from "react-bootstrap";

import {
  FiCheckCircle,
  FiXCircle,
  FiAlertTriangle,
  FiInfo,
  FiTrash2,
  FiLogOut,
} from "react-icons/fi";

// Styles
import "../styles/MessageModal.css";

// Message Types
const messageTypes = {
  success: {
    icon: FiCheckCircle,
    title: "Successful",
    confirmText: "Done",
  },
  error: {
    icon: FiXCircle,
    title: "Something went wrong",
    confirmText: "Got it",
  },
  warning: {
    icon: FiAlertTriangle,
    title: "Confirmation required",
    confirmText: "Continue",
  },
  info: {
    icon: FiInfo,
    title: "Information",
    confirmText: "Okay",
  },
  delete: {
    icon: FiTrash2,
    title: "Confirm deletion",
    confirmText: "Yes, delete",
  },
  logout: {
    icon: FiLogOut,
    title: "Confirm Logout",
    confirmText: "Yes, logout",
  },
};

function MessageModal({
  show = false,
  type = "info",
  title = "",
  message = "",
  confirmText = "",
  cancelText = "Cancel",
  showCancel = false,
  loading = false,
  onConfirm,
  onClose,
}) {
  // Modal Identification
  const modalId = useId();

  // Current Message Configuration
  const messageType = Object.hasOwn(messageTypes, type)
    ? type
    : "info";

  const configuration = messageTypes[messageType];
  const Icon = configuration.icon;

  // Close Message Modal
  function handleClose() {
    if (loading) return;

    onClose?.();
  }

  // Confirm Action
  function handleConfirm() {
    if (loading) return;

    if (onConfirm) {
      onConfirm();
    } else {
      handleClose();
    }
  }

  // Frontend UI
  return (
    <>
      <Modal
        show={show}
        onHide={handleClose}
        centered
        backdrop={loading ? "static" : true}
        keyboard={!loading}
        className="bq-message-modal"
        backdropClassName="bq-message-backdrop"
        aria-labelledby={`${modalId}-title`}
        aria-describedby={
          message ? `${modalId}-description` : undefined
        }
      >
        <Modal.Body
          className={`bq-message-body bq-message-${messageType}`}
          aria-busy={loading}
        >
          {/* Message Icon */}
          <div className="bq-message-icon">
            <Icon aria-hidden="true" />
          </div>

          {/* Message Heading */}
          <h2
            id={`${modalId}-title`}
            className="bq-message-title"
          >
            {title || configuration.title}
          </h2>

          {/* Message Description */}
          {message && (
            <p
              id={`${modalId}-description`}
              className="bq-message-description"
            >
              {message}
            </p>
          )}

          {/* Message Actions */}
          <div className="bq-message-actions">
            {showCancel && (
              <button
                type="button"
                className="bq-message-cancel-btn"
                onClick={handleClose}
                disabled={loading}
                autoFocus
              >
                {cancelText}
              </button>
            )}

            <button
              type="button"
              className="bq-message-confirm-btn"
              onClick={handleConfirm}
              disabled={loading || (!onConfirm && !onClose)}
            >
              {loading ? (
                <>
                  <span
                    className="bq-message-spinner"
                    aria-hidden="true"
                  />

                  Please wait...
                </>
              ) : (
                confirmText || configuration.confirmText
              )}
            </button>
          </div>
        </Modal.Body>
      </Modal>
    </>
  );
}

export default MessageModal;