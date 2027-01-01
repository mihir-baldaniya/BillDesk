// Imports
import { useState } from "react";
import { FiPackage, FiEye, FiChevronRight } from "react-icons/fi";
// Components
import ItemDetailsModal from "./ItemDetailsModal";
// Currency Context
import { useCurrency } from "../../../app/providers/CurrencyProvider";
// Currency Utilities
import {
  formatCurrency,
  convertCurrency,
} from "../../../shared/utils/currency";
// Styles
import "../styles/ItemTable.css";
// Item Table
function ItemTable({ items = [], currency = "INR", onUpdate, onDelete }) {
  // Global Currency Information
  const { displayCurrency, rates, locale } = useCurrency();
  // Selected Item
  const [selectedItem, setSelectedItem] = useState(null);
  // Format Item Price
  function getItemPrice(item) {
    const amount = item.rate;
    const sourceCurrency = item.currency;
    if (!sourceCurrency) {
      const originalRate = Number.isFinite(item.rate) ? String(item.rate) : "—";
      return {
        displayPrice: `${originalRate} (Currency unconfirmed)`,
        originalPrice: `${originalRate} (Currency unconfirmed)`,
        showOriginal: false,
      };
    }
    const targetCurrency = displayCurrency || sourceCurrency;
    if (!Number.isFinite(amount)) {
      return {
        displayPrice: "—",
        originalPrice: "—",
        showOriginal: false,
      };
    }
    const originalPrice = formatCurrency(
      amount,
      sourceCurrency,
      locale || "en-IN"
    );
    const convertedAmount = convertCurrency(
      amount,
      sourceCurrency,
      targetCurrency,
      rates
    );
    if (convertedAmount === null) {
      return {
        displayPrice: `${originalPrice} (${sourceCurrency})`,
        originalPrice,
        showOriginal: false,
      };
    }
    const showOriginal = sourceCurrency !== targetCurrency;
    const formattedPrice = formatCurrency(
      convertedAmount,
      targetCurrency,
      locale || "en-IN"
    );
    return {
      displayPrice: showOriginal ? `≈ ${formattedPrice}` : formattedPrice,
      originalPrice,
      sourceCurrency,
      showOriginal,
    };
  }
  // Update Selected Item
  function handleUpdateItem(item) {
    setSelectedItem(null);
    onUpdate(item);
  }
  // Delete Selected Item
  function handleDeleteItem(item) {
    setSelectedItem(null);
    onDelete(item);
  }
  // Selected Item Price
  const selectedPrice = selectedItem ? getItemPrice(selectedItem) : null;
  // Frontend UI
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
              {items.map((item) => {
                const price = getItemPrice(item);
                return (
                  <tr key={item._id}>
                    {/* Item Image */}
                    <td>
                      <div className="item-table-image">
                        {item.imageUrl ? (
                          <img
                            src={item.imageUrl}
                            alt={item.name}
                            loading="lazy"
                          />
                        ) : (
                          <FiPackage size={24} aria-hidden="true" />
                        )}
                      </div>
                    </td>
                    {/* Item Name */}
                    <td>
                      <span className="item-table-name">{item.name}</span>
                    </td>
                    {/* Item Type */}
                    <td className="item-table-type">
                      {item.itemType === "service" ? "Service" : "Product"}
                    </td>
                    {/* Item Price */}
                    <td>
                      <div className="item-table-price">
                        <strong>{price.displayPrice}</strong>
                        {item.unit && <span> / {item.unit}</span>}
                      </div>
                      {price.showOriginal && (
                        <small className="item-original-price">
                          {price.originalPrice} ({price.sourceCurrency})
                        </small>
                      )}
                    </td>
                    {/* Tax Information */}
                    <td>
                      <span className="item-table-tax">
                        {item.taxRate ?? 0}%
                      </span>
                    </td>
                    {/* HSN/SAC Code */}
                    <td>
                      <span className="item-table-hsn">
                        {item.hsnSacCode || "—"}
                      </span>
                    </td>
                    {/* Item Actions */}
                    <td>
                      <div className="item-table-actions">
                        <button
                          type="button"
                          className="item-table-view-btn"
                          onClick={() => setSelectedItem(item)}
                          title="View Item"
                          aria-label={`View ${item.name}`}
                        >
                          <FiEye size={18} aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      {/* Mobile Item List */}
      <div className="item-mobile-list">
        {items.map((item) => {
          const price = getItemPrice(item);
          return (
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
                {price.displayPrice}
                {price.showOriginal && (
                  <small className="item-original-price">
                    {price.originalPrice} ({price.sourceCurrency})
                  </small>
                )}
              </span>
              <FiChevronRight
                className="item-mobile-arrow"
                aria-hidden="true"
              />
            </button>
          );
        })}
      </div>
      {/* Item Details Modal */}
      {selectedItem && (
        <ItemDetailsModal
          item={selectedItem}
          price={selectedPrice.originalPrice}
          convertedPrice={
            selectedPrice.showOriginal ? selectedPrice.displayPrice : ""
          }
          onClose={() => setSelectedItem(null)}
          onUpdate={handleUpdateItem}
          onDelete={handleDeleteItem}
        />
      )}
    </>
  );
}
export default ItemTable;
