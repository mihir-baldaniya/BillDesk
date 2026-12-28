// Imports
import { useState } from "react";
import {
  FiPlus,
  FiMinus,
  FiTrash2,
  FiPackage,
  FiChevronDown,
  FiChevronUp,
} from "react-icons/fi";

// Components
import InvoiceItemSelector from "./InvoiceItemSelector";

// Utilities
import {
  calculateInvoicePreview,
  formatCurrency,
} from "../utils/invoiceCalculation";

// Styles
import "../styles/InvoiceItemForm.css";

// Invoice Item Form
function InvoiceItemForm({
  items = [],
  catalogue = [],
  itemFields = [],
  defaultUnit = "pcs",
  currency = "INR",
  taxMode = "none",
  taxPricing = "exclusive",
  onChange,
}) {
  const [showSelector, setShowSelector] = useState(false);
  const [expandedItem, setExpandedItem] = useState(null);

  // Add Custom Item
  function handleAddItem() {
    const newItem = {
      localId: crypto.randomUUID(),
      itemId: null,
      description: "",
      quantity: 1,
      unit: defaultUnit,
      rate: "",
      discountRate: 0,
      taxRate: 0,
      hsnSacCode: "",
      additionalFields: {},
    };

    onChange([...items, newItem]);
    setExpandedItem(newItem.localId);
  }

  // Update Item Field
  function handleItemChange(index, name, value) {
    const updatedItems = items.map((item, itemIndex) =>
      itemIndex === index
        ? { ...item, [name]: value }
        : item,
    );

    onChange(updatedItems);
  }

  // Remove Item
  function handleRemoveItem(index) {
    onChange(
      items.filter((_, itemIndex) => itemIndex !== index),
    );
  }

  // Increase or Decrease Quantity
  function handleQuantity(index, change) {
    const quantity = Number(items[index].quantity);

    if (!Number.isFinite(quantity)) return;

    const updatedQuantity = Number(
      (quantity + change).toFixed(6),
    );

    if (updatedQuantity <= 0) {
      handleRemoveItem(index);
      return;
    }

    handleItemChange(index, "quantity", updatedQuantity);
  }

  // Update Business-Specific Fields
  function handleAdditionalField(index, name, value) {
    const additionalFields = {
      ...items[index].additionalFields,
      [name]: value,
    };

    handleItemChange(index, "additionalFields", additionalFields);
  }

  // Calculate Individual Item Total
  function getItemAmount(item) {
    try {
      const result = calculateInvoicePreview(
        [item],
        taxMode,
        taxPricing,
        currency,
      );

      return formatCurrency(
        result.totals.totalAmount,
        currency,
      );
    } catch {
      return "—";
    }
  }

  // Show or Hide Item Details
  function handleExpand(itemId) {
    setExpandedItem((previous) =>
      previous === itemId ? null : itemId,
    );
  }

  return (
    <>
      <section className="invoice-item-section">
        {/* Section Header */}
        <div className="invoice-item-header">
          <h3>Items & Services</h3>

          <button
            type="button"
            className="invoice-item-add-btn"
            onClick={() => setShowSelector(true)}
          >
            <FiPlus size={17} />
            Choose Product
          </button>
        </div>

        {/* Empty State */}
        {items.length === 0 ? (
          <div className="invoice-item-empty">
            <FiPackage size={32} />
            <p>No items added yet</p>
            <span>Choose a product or add a custom item.</span>
          </div>
        ) : null}

        {/* Selected Invoice Items */}
        {items.map((item, index) => {
          const itemId = item.localId ?? item._id ?? index;
          const isExpanded = expandedItem === itemId;

          return (
            <div className="invoice-item-card" key={itemId}>
              {/* Item Information */}
              <div className="invoice-item-card-header">
                <div className="invoice-item-info">
                  <h4>{item.description || "Custom Item"}</h4>
                  <p>
                    {currency} {item.rate === "" ? "0.00" : item.rate}
                    {" / "}
                    {item.unit}
                  </p>
                </div>

                <button
                  type="button"
                  className="invoice-item-delete-btn"
                  aria-label={`Remove item ${index + 1}`}
                  onClick={() => handleRemoveItem(index)}
                >
                  <FiTrash2 size={16} />
                </button>
              </div>

              {/* Quantity and Item Amount */}
              <div className="invoice-item-summary">
                <div className="invoice-item-quantity">
                  <button
                    type="button"
                    onClick={() => handleQuantity(index, -1)}
                    aria-label="Decrease quantity"
                  >
                    <FiMinus size={16} />
                  </button>

                  <input
                    type="number"
                    min="0.000001"
                    step="0.000001"
                    value={item.quantity}
                    aria-label="Item quantity"
                    onChange={(event) =>
                      handleItemChange(
                        index,
                        "quantity",
                        event.target.value,
                      )
                    }
                  />

                  <button
                    type="button"
                    onClick={() => handleQuantity(index, 1)}
                    aria-label="Increase quantity"
                  >
                    <FiPlus size={16} />
                  </button>
                </div>

                <strong className="invoice-item-amount">
                  {getItemAmount(item)}
                </strong>
              </div>

              {/* Expand Item Details */}
              <button
                type="button"
                className="invoice-item-edit-btn"
                onClick={() => handleExpand(itemId)}
                aria-expanded={isExpanded}
              >
                {isExpanded ? "Hide Details" : "Edit Details"}

                {isExpanded ? (
                  <FiChevronUp size={16} />
                ) : (
                  <FiChevronDown size={16} />
                )}
              </button>

              {/* Additional Item Information */}
              {isExpanded ? (
                <div className="invoice-item-edit-content">
                  {/* Description */}
                  <label className="invoice-item-field">
                    <span>Description</span>
                    <input
                      type="text"
                      value={item.description}
                      placeholder="Product or service name"
                      maxLength={500}
                      onChange={(event) =>
                        handleItemChange(
                          index,
                          "description",
                          event.target.value,
                        )
                      }
                    />
                  </label>

                  {/* Rate and Unit */}
                  <div className="invoice-item-grid">
                    <label className="invoice-item-field">
                      <span>Rate ({currency})</span>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={item.rate}
                        placeholder="0.00"
                        onChange={(event) =>
                          handleItemChange(
                            index,
                            "rate",
                            event.target.value,
                          )
                        }
                      />
                    </label>

                    <label className="invoice-item-field">
                      <span>Unit</span>
                      <input
                        type="text"
                        value={item.unit}
                        placeholder="pcs, kg, hr"
                        maxLength={30}
                        onChange={(event) =>
                          handleItemChange(
                            index,
                            "unit",
                            event.target.value,
                          )
                        }
                      />
                    </label>
                  </div>

                  {/* Discount and Tax */}
                  <div className="invoice-item-grid">
                    <label className="invoice-item-field">
                      <span>Discount (%)</span>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.01"
                        value={item.discountRate}
                        onChange={(event) =>
                          handleItemChange(
                            index,
                            "discountRate",
                            event.target.value,
                          )
                        }
                      />
                    </label>

                    {taxMode !== "none" ? (
                      <label className="invoice-item-field">
                        <span>GST (%)</span>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          step="0.01"
                          value={item.taxRate}
                          onChange={(event) =>
                            handleItemChange(
                              index,
                              "taxRate",
                              event.target.value,
                            )
                          }
                        />
                      </label>
                    ) : null}
                  </div>

                  {/* HSN / SAC Code */}
                  {taxMode !== "none" ? (
                    <label className="invoice-item-field">
                      <span>HSN / SAC Code</span>
                      <input
                        type="text"
                        value={item.hsnSacCode ?? ""}
                        placeholder="Enter HSN/SAC code"
                        maxLength={20}
                        onChange={(event) =>
                          handleItemChange(
                            index,
                            "hsnSacCode",
                            event.target.value,
                          )
                        }
                      />
                    </label>
                  ) : null}

                  {/* Business-Specific Fields */}
                  {itemFields.length > 0 ? (
                    <div className="invoice-item-grid">
                      {itemFields.map((field) => {
                        const key =
                          typeof field === "string"
                            ? field
                            : field.name ?? field.key;

                        if (!key) return null;

                        const label =
                          typeof field === "string"
                            ? field.replace(/([A-Z])/g, " $1")
                            : field.label ?? key;

                        return (
                          <label
                            key={key}
                            className="invoice-item-field"
                          >
                            <span>{label}</span>

                            <input
                              type="text"
                              value={
                                item.additionalFields?.[key] ?? ""
                              }
                              placeholder={`Enter ${label.toLowerCase()}`}
                              maxLength={500}
                              onChange={(event) =>
                                handleAdditionalField(
                                  index,
                                  key,
                                  event.target.value,
                                )
                              }
                            />
                          </label>
                        );
                      })}
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          );
        })}

        {/* Add Custom Item */}
        <button
          type="button"
          className="invoice-item-more-btn"
          onClick={handleAddItem}
        >
          <FiPlus size={17} />
          Add Custom Item
        </button>
      </section>

      {/* Product Selection Modal */}
      <InvoiceItemSelector
        show={showSelector}
        catalogue={catalogue}
        items={items}
        currency={currency}
        onChange={onChange}
        onClose={() => setShowSelector(false)}
      />
    </>
  );
}

export default InvoiceItemForm;