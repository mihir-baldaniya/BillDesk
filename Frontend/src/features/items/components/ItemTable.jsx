// Imports
import { useState } from "react";
import {
  FiPackage,
  FiEdit2,
  FiTrash2,
  FiChevronRight,
} from "react-icons/fi";

import ItemDetailsModal from "./ItemDetailsModal";
import "../styles/ItemTable.css";
function ItemTable({ items, currency, onUpdate, onDelete }) {
  // Selected Product
  const [selectedItem, setSelectedItem] = useState(null);

  // Currency Formatter
  const currencyFormatter = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: currency,
    minimumFractionDigits: 2,
  });

  // Open Product Details
  function handleViewItem(item) {
    setSelectedItem(item);
  }

  // Close Product Details
  function handleCloseDetails() {
    setSelectedItem(null);
  }

  // Update Selected Product
  function handleUpdateItem(item) {
    setSelectedItem(null);
    onUpdate(item);
  }

  // Delete Selected Product
  function handleDeleteItem(item) {
    setSelectedItem(null);
    onDelete(item);
  }

  // Frontend UI
  return (
    <>
      {/* Desktop and Tablet Table */}
      <div className="item-table-container">
        <div className="item-table-scroll">
          <table className="item-table">
            {/* Table Header */}
            <thead>
              <tr>
                <th scope="col">Image</th>
                <th scope="col">Product Name</th>
                <th scope="col">Price</th>
                <th scope="col">Tax</th>
                <th scope="col">HSN/SAC Code</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>

            {/* Table Data */}
            <tbody>
              {items.map((item) => (
                <tr key={item._id}>
                  <td>
                    <div className="item-table-image">
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          loading="lazy"
                        />
                      ) : (
                        <FiPackage size={24} />
                      )}
                    </div>
                  </td>

                  <td>
                    <span className="item-table-name">
                      {item.name}
                    </span>
                  </td>

                  <td>
                    <div className="item-table-price">
                      <strong>
                        {currencyFormatter.format(item.rate)}
                      </strong>

                      {item.unit && (
                        <span> / {item.unit}</span>
                      )}
                    </div>
                  </td>

                  <td>
                    <span className="item-table-tax">
                      {item.taxRate ?? 0}%
                    </span>
                  </td>

                  <td>
                    <span className="item-table-hsn">
                      {item.hsnSacCode || "—"}
                    </span>
                  </td>

                  <td>
                    <div className="item-table-actions">
                      <button
                        type="button"
                        className="item-table-update-btn"
                        onClick={() => onUpdate(item)}
                        title="Update Item"
                        aria-label={`Update ${item.name}`}
                      >
                        <FiEdit2 size={17} />
                      </button>

                      <button
                        type="button"
                        className="item-table-delete-btn"
                        onClick={() => onDelete(item)}
                        title="Delete Item"
                        aria-label={`Delete ${item.name}`}
                      >
                        <FiTrash2 size={17} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Product List */}
      <div className="item-mobile-list">
        {items.map((item) => (
          <button
            key={item._id}
            type="button"
            className="item-mobile-row"
            onClick={() => handleViewItem(item)}
            aria-label={`View details of ${item.name}`}
          >
            <span className="item-mobile-name">
              {item.name}
            </span>

            <span className="item-mobile-price">
              {currencyFormatter.format(item.rate)}
            </span>

            <FiChevronRight className="item-mobile-arrow" />
          </button>
        ))}
      </div>

      {/* Selected Product Details */}
      {selectedItem && (
        <ItemDetailsModal
          item={selectedItem}
          price={currencyFormatter.format(selectedItem.rate)}
          onClose={handleCloseDetails}
          onUpdate={handleUpdateItem}
          onDelete={handleDeleteItem}
        />
      )}
    </>
  );
}

export default ItemTable;