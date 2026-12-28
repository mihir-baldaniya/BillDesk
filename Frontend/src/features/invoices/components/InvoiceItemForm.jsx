// Imports
import { FiPlus, FiTrash2 } from "react-icons/fi";

// Utilities
import {
  calculateInvoicePreview,
  formatCurrency,
} from "../utils/invoiceCalculation";

// Styles
import "../styles/InvoiceItemForm.css";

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
  // Add New Item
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
  }

  // Update Item Field
  function handleItemChange(index, name, value) {
    const updatedItems = [...items];

    updatedItems[index] = {
      ...updatedItems[index],
      [name]: value,
    };

    onChange(updatedItems);
  }

  // Select Item from Catalogue
  function handleCatalogueSelect(index, id) {
    if (id === "") {
      handleItemChange(index, "itemId", null);
      return;
    }

    const selectedItem = catalogue.find((item) => item._id === id);

    if (!selectedItem) return;

    const updatedItems = [...items];

    updatedItems[index] = {
      ...updatedItems[index],
      itemId: selectedItem._id,
      description: selectedItem.name,
      rate: selectedItem.rate,
      unit: selectedItem.unit ?? defaultUnit,
      taxRate: selectedItem.taxRate ?? 0,
      hsnSacCode: selectedItem.hsnSacCode ?? "",
      additionalFields: {},
    };

    onChange(updatedItems);
  }

  // Update Business-Specific Fields
  function handleAdditionalField(index, name, value) {
    const additionalFields = {
      ...items[index].additionalFields,
      [name]: value,
    };

    handleItemChange(index, "additionalFields", additionalFields);
  }

  // Remove Item
  function handleRemoveItem(index) {
    const updatedItems = items.filter(
      (_, itemIndex) => itemIndex !== index,
    );

    onChange(updatedItems);
  }

  // Calculate Individual Item Amount
  function getItemAmount(item) {
    try {
      const result = calculateInvoicePreview(
        [item],
        taxMode,
        taxPricing,
        currency,
      );

      const total = result.totals.total ?? result.totals.grandTotal;

      if (total === undefined) return "—";

      return formatCurrency(total, currency);
    } catch {
      return "—";
    }
  }

  return (
    <section className="invoice-item-section">
      {/* Section Header */}
      <div className="invoice-item-header">
        <h3>Items & Services</h3>

        <button
          type="button"
          className="invoice-item-add-btn"
          onClick={handleAddItem}
        >
          <FiPlus />
          Add Item
        </button>
      </div>

      {/* Empty State */}
      {items.length === 0 ? (
        <div className="invoice-item-empty">
          <p>No items added yet</p>
          <span>Add products or services to your invoice.</span>
        </div>
      ) : null}

      {/* Item List */}
      {items.map((item, index) => (
        <div
          className="invoice-item-card"
          key={item.localId ?? item._id ?? index}
        >
          {/* Item Header */}
          <div className="invoice-item-card-header">
            <h4>Item {index + 1}</h4>

            <button
              type="button"
              className="invoice-item-delete-btn"
              aria-label={`Remove item ${index + 1}`}
              onClick={() => handleRemoveItem(index)}
            >
              <FiTrash2 />
            </button>
          </div>

          {/* Existing Catalogue */}
          {catalogue.length > 0 ? (
            <label className="invoice-item-field">
              <span>Choose from Catalogue</span>
              <select
                value={item.itemId ?? ""}
                onChange={(event) =>
                  handleCatalogueSelect(index, event.target.value)
                }
              >
                <option value="">Enter manually</option>

                {catalogue.map((product) => (
                  <option key={product._id} value={product._id}>
                    {product.name}
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          {/* Item Description */}
          <label className="invoice-item-field">
            <span>Description</span>
            <input
              type="text"
              placeholder="Product or service name"
              value={item.description}
              onChange={(event) =>
                handleItemChange(index, "description", event.target.value)
              }
            />
          </label>

          {/* Quantity and Unit */}
          <div className="invoice-item-grid">
            <label className="invoice-item-field">
              <span>Quantity</span>
              <input
                type="number"
                min="0.000001"
                step="any"
                value={item.quantity}
                onChange={(event) =>
                  handleItemChange(index, "quantity", event.target.value)
                }
              />
            </label>

            <label className="invoice-item-field">
              <span>Unit</span>
              <input
                type="text"
                placeholder="pcs, kg, hr, box"
                value={item.unit}
                onChange={(event) =>
                  handleItemChange(index, "unit", event.target.value)
                }
              />
            </label>
          </div>

          {/* Rate and Discount */}
          <div className="invoice-item-grid">
            <label className="invoice-item-field">
              <span>Rate ({currency})</span>
              <input
                type="number"
                min="0"
                step="any"
                placeholder="0.00"
                value={item.rate}
                onChange={(event) =>
                  handleItemChange(index, "rate", event.target.value)
                }
              />
            </label>

            <label className="invoice-item-field">
              <span>Discount (%)</span>
              <input
                type="number"
                min="0"
                max="100"
                step="0.01"
                value={item.discountRate}
                onChange={(event) =>
                  handleItemChange(index, "discountRate", event.target.value)
                }
              />
            </label>
          </div>

          {/* GST Information */}
          {taxMode !== "none" ? (
            <div className="invoice-item-grid">
              <label className="invoice-item-field">
                <span>GST (%)</span>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  value={item.taxRate}
                  onChange={(event) =>
                    handleItemChange(index, "taxRate", event.target.value)
                  }
                />
              </label>

              <label className="invoice-item-field">
                <span>HSN / SAC Code</span>
                <input
                  type="text"
                  placeholder="Enter HSN/SAC code"
                  value={item.hsnSacCode}
                  onChange={(event) =>
                    handleItemChange(index, "hsnSacCode", event.target.value)
                  }
                />
              </label>
            </div>
          ) : null}

          {/* Business-Specific Item Fields */}
          {itemFields.length > 0 ? (
            <div className="invoice-item-grid">
              {itemFields.map((field) => {
                const key = typeof field === "string" ? field : field.key;
                const label = typeof field === "string"
                  ? field.replace(/([A-Z])/g, " $1")
                  : field.label ?? key;

                return (
                  <label key={key} className="invoice-item-field">
                    <span className="invoice-item-custom-label">
                      {label}
                    </span>

                    <input
                      type="text"
                      placeholder={`Enter ${label.toLowerCase()}`}
                      value={item.additionalFields?.[key] ?? ""}
                      onChange={(event) =>
                        handleAdditionalField(index, key, event.target.value)
                      }
                    />
                  </label>
                );
              })}
            </div>
          ) : null}

          {/* Item Total */}
          <div className="invoice-item-total">
            <span>Item Total</span>
            <strong>{getItemAmount(item)}</strong>
          </div>
        </div>
      ))}

      {/* Add More Items */}
      {items.length > 0 ? (
        <button
          type="button"
          className="invoice-item-more-btn"
          onClick={handleAddItem}
        >
          <FiPlus />
          Add Another Item
        </button>
      ) : null}
    </section>
  );
}

export default InvoiceItemForm;