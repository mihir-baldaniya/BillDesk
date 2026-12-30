import { useState } from "react";
import { FiPackage, FiEye, FiChevronRight } from "react-icons/fi";

import ItemDetailsModal from "./ItemDetailsModal";
import "../styles/ItemTable.css";

function ItemTable({ items, currency = "INR", onUpdate, onDelete }) {
  const [selectedItem, setSelectedItem] = useState(null);

  const currencyFormatter = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
  });

  function handleUpdateItem(item) {
    setSelectedItem(null);
    onUpdate(item);
  }

  function handleDeleteItem(item) {
    setSelectedItem(null);
    onDelete(item);
  }

  return (
    <>
      {/* Desktop Table */}
      <div className="item-table-container">
        <div className="item-table-scroll">
          <table className="item-table">
            <thead>
              <tr>
                <th scope="col">Image</th>
                <th scope="col">Item Name</th>
                <th scope="col">Type</th>
                <th scope="col">Price</th>
                <th scope="col">Tax</th>
                <th scope="col">HSN/SAC Code</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>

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

                  <td className="item-table-type">
                    {item.itemType === "service"
                      ? "Service"
                      : "Product"}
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
                        className="item-table-view-btn"
                        onClick={() => setSelectedItem(item)}
                        title="View Item"
                        aria-label={`View ${item.name}`}
                      >
                        <FiEye size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Item List */}
      <div className="item-mobile-list">
        {items.map((item) => (
          <button
            key={item._id}
            type="button"
            className="item-mobile-row"
            onClick={() => setSelectedItem(item)}
            aria-label={`View details of ${item.name}`}
          >
            <span className="item-mobile-name">
              {item.name}

              <small className="item-mobile-meta">
                {item.itemType === "service" ? "Service" : "Product"}
              </small>
            </span>

            <span className="item-mobile-price">
              {currencyFormatter.format(item.rate)}
            </span>

            <FiChevronRight className="item-mobile-arrow" />
          </button>
        ))}
      </div>

      {/* Item Details Modal */}
      {selectedItem && (
        <ItemDetailsModal
          item={selectedItem}
          price={currencyFormatter.format(selectedItem.rate)}
          onClose={() => setSelectedItem(null)}
          onUpdate={handleUpdateItem}
          onDelete={handleDeleteItem}
        />
      )}
    </>
  );
}

export default ItemTable;