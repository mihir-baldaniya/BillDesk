import { Modal } from "react-bootstrap";
import { FiX, FiEdit2, FiTrash2 } from "react-icons/fi";

import "../../../shared/styles/DetailsModal.css";
import "../styles/ClientTable.css";

function ClientDetailsModal({
  show,
  client,
  onClose,
  onUpdate,
  onDelete,
}) {
  return (
    <>
      {client && (
        <Modal
          show={show}
          onHide={onClose}
          centered
          scrollable
          animation={false}
          className="item-details-modal"
          aria-labelledby="client-details-title"
        >
          <Modal.Body>
            {/* Modal Header */}
            <div className="item-details-header">
              <h2 id="client-details-title">Client Details</h2>

              <button
                type="button"
                className="item-details-close-btn"
                onClick={onClose}
                aria-label="Close client details"
              >
                <FiX size={20} />
              </button>
            </div>

            {/* Client Profile */}
            <div className="item-details-heading">
              <div className="d-flex justify-content-center mb-3">
                <div className="client-avatar">
                  {client.name.charAt(0).toUpperCase()}
                </div>
              </div>

              <h2>{client.name}</h2>

              <p className="item-details-description">
                {client.businessName || "Individual Client"}
              </p>
            </div>

            {/* Client Information */}
            <div className="item-details-info">
              <div className="item-details-row">
                <span>Phone Number</span>
                <strong>{client.phone || "—"}</strong>
              </div>

              <div className="item-details-row">
                <span>Email Address</span>
                <strong>{client.email || "—"}</strong>
              </div>

              <div className="item-details-row">
                <span>Address</span>
                <strong>{client.address || "—"}</strong>
              </div>

              <div className="item-details-row">
                <span>City</span>
                <strong>{client.city || "—"}</strong>
              </div>

              <div className="item-details-row">
                <span>State</span>
                <strong>{client.state || "—"}</strong>
              </div>

              <div className="item-details-row">
                <span>Country</span>
                <strong>{client.country || "—"}</strong>
              </div>

              <div className="item-details-row">
                <span>GST Number</span>
                <strong>{client.gstNumber || "—"}</strong>
              </div>
            </div>

            {/* Client Actions */}
            <div className="item-details-actions">
              <button
                type="button"
                className="item-details-update-btn"
                onClick={() => onUpdate(client)}
                title="Update Client"
                aria-label="Update Client"
              >
                <FiEdit2 size={18} />
              </button>

              <button
                type="button"
                className="item-details-delete-btn"
                onClick={() => onDelete(client)}
                title="Delete Client"
                aria-label="Delete Client"
              >
                <FiTrash2 size={18} />
              </button>
            </div>
          </Modal.Body>
        </Modal>
      )}
    </>
  );
}

export default ClientDetailsModal;