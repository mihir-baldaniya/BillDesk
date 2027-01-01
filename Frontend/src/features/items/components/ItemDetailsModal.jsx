// Imports
import { Modal } from "react-bootstrap";
import { FiX, FiPackage, FiEdit2, FiTrash2 } from "react-icons/fi";
// Styles
import "../styles/ItemDetailsModal.css";
// Item Details Modal
function ItemDetailsModal({
  item,
  price,
  convertedPrice = "",
  onClose,
  onUpdate,
  onDelete,
}) {
  const itemType = item.itemType ?? "product";
  // Frontend UI
  return (
    <>
      <Modal
        show={true}
        onHide={onClose}
        centered
        animation={false}
        className="billquick-item-details-modal"
        aria-labelledby="product-details-title"
      >
        <Modal.Body>
          {/* Modal Header */}
          <div className="product-details-header">
            <h2 id="product-details-title">Item Details</h2>
            <button
              type="button"
              className="product-details-close"
              onClick={onClose}
              aria-label="Close item details"
            >
              <FiX size={22} aria-hidden="true" />
            </button>
          </div>
          {/* Item Image */}
          <div className="product-details-image">
            {item.imageUrl ? (
              <img src={item.imageUrl} alt={item.name} />
            ) : (
              <FiPackage size={32} aria-hidden="true" />
            )}
          </div>
          {/* Item Description */}
          <h3 className="product-details-name">{item.name}</h3>
          {item.description && (
            <p className="product-details-description">
              {item.description}
            </p>
          )}
          {/* Item Information */}
          <div className="product-details-list">
            <div className="product-details-row">
              <span>Item Type</span>
              <strong>
                {itemType === "service" ? "Service" : "Product"}
              </strong>
            </div>
            <div className="product-details-row">
              <span>Rate</span>
              <strong>{price}</strong>
            </div>
            {/* Display Currency Estimate */}
            {convertedPrice && (
              <div className="product-details-row product-details-converted">
                <span>Estimated rate</span>
                <strong>{convertedPrice}</strong>
              </div>
            )}
            <div className="product-details-row">
              <span>Unit</span>
              <strong>{item.unit || "—"}</strong>
            </div>
            <div className="product-details-row">
              <span>Tax Rate</span>
              <strong>{item.taxRate ?? 0}%</strong>
            </div>
            <div className="product-details-row">
              <span>HSN/SAC Code</span>
              <strong>{item.hsnSacCode || "—"}</strong>
            </div>
          </div>
        </Modal.Body>
        {/* Update and Delete Actions */}
        <Modal.Footer className="product-details-actions">
          <button
            type="button"
            className="product-details-update-btn"
            onClick={() => onUpdate(item)}
            title="Update Item"
            aria-label="Update item"
          >
            <FiEdit2 size={20} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="product-details-delete-btn"
            onClick={() => onDelete(item)}
            title="Delete Item"
            aria-label="Delete item"
          >
            <FiTrash2 size={20} aria-hidden="true" />
          </button>
        </Modal.Footer>
      </Modal>
    </>
  );
}
export default ItemDetailsModal;