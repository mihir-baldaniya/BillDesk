// Imports
import { Modal } from "react-bootstrap";
import {
  FiX,
  FiPackage,
  FiEdit2,
  FiTrash2,
} from "react-icons/fi";

import "../../../shared/styles/DetailsModal.css";
function ItemDetailsModal({
  item,
  price,
  onClose,
  onUpdate,
  onDelete,
}) {
  // Frontend UI
  return (
    <>
      <Modal
        show={true}
        onHide={onClose}
        centered
        animation={false}
        className="item-details-modal"
        aria-labelledby="item-details-title"
      >
        <Modal.Body>
          {/* Header */}
          <div className="item-details-header">
            <h3 id="item-details-title">
              Product Details
            </h3>

            <button
              type="button"
              className="item-details-close-btn"
              onClick={onClose}
              aria-label="Close product details"
            >
              <FiX size={22} />
            </button>
          </div>

          {/* Product Image */}
          <div className="item-details-image">
            {item.imageUrl ? (
              <img
                src={item.imageUrl}
                alt={item.name}
              />
            ) : (
              <FiPackage size={48} />
            )}
          </div>

          {/* Product Name and Price */}
          <div className="item-details-heading">
            <h2>{item.name}</h2>

            <div className="item-details-price">
              <strong>{price}</strong>

              {item.unit && (
                <span> / {item.unit}</span>
              )}
            </div>
          </div>

          {/* Product Information */}
          <div className="item-details-info">
            <div className="item-details-row">
              <span>Unit</span>
              <strong>{item.unit || "—"}</strong>
            </div>

            <div className="item-details-row">
              <span>Tax Rate</span>
              <strong>{item.taxRate ?? 0}%</strong>
            </div>

            <div className="item-details-row">
              <span>HSN/SAC Code</span>
              <strong>{item.hsnSacCode || "—"}</strong>
            </div>
          </div>

          {/* Product Description */}
          {item.description && (
            <div className="item-details-description">
              <h6>Description</h6>
              <p>{item.description}</p>
            </div>
          )}

          {/* Product Actions */}
          <div className="item-details-actions">
            <button
              type="button"
              className="item-details-update-btn"
              onClick={() => onUpdate(item)}
              title="Update Item"
              aria-label={`Update ${item.name}`}
            >
              <FiEdit2 size={19} />
            </button>

            <button
              type="button"
              className="item-details-delete-btn"
              onClick={() => onDelete(item)}
              title="Delete Item"
              aria-label={`Delete ${item.name}`}
            >
              <FiTrash2 size={19} />
            </button>
          </div>
        </Modal.Body>
      </Modal>
    </>
  );
}

export default ItemDetailsModal;