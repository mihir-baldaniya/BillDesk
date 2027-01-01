// Imports
import { useState } from "react";
import { Modal } from "react-bootstrap";
import { FiSearch, FiPlus, FiMinus, FiPackage } from "react-icons/fi";
// Styles
import "../styles/InvoiceItemSelector.css";
// Invoice Item Selector
function InvoiceItemSelector({
  show,
  catalogue = [],
  items = [],
  currency = "",
  onChange,
  onClose,
}) {
  const [search, setSearch] = useState("");
  // Validate Product Currency
  function isAvailableProduct(product) {
    return (
      Boolean(currency) &&
      product.currency === currency &&
      !product.requiresCurrencyReview &&
      Number.isFinite(product.rate) &&
      product.rate >= 0
    );
  }
  // Filter Available Products
  const searchQuery = search.trim().toLowerCase();
  const filteredProducts = catalogue.filter(
    (product) =>
      isAvailableProduct(product) &&
      product.name.toLowerCase().includes(searchQuery),
  );
  // Format Original Invoice Currency
  function formatRate(rate) {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
    }).format(rate);
  }
  // Get Selected Product
  function getSelectedItem(productId) {
    return items.find((item) => item.itemId === productId);
  }
  // Get Total Selected Quantity
  function getSelectedQuantity(productId) {
    const quantity = items
      .filter((item) => item.itemId === productId)
      .reduce(
        (total, item) => total + Number(item.quantity || 0),
        0,
      );
    return Number(quantity.toFixed(6));
  }
  // Increase Product Quantity
  function handleIncrease(product) {
    if (!isAvailableProduct(product)) return;
    const selected = getSelectedItem(product._id);
    if (selected) {
      const quantity = Number(selected.quantity);
      if (!Number.isFinite(quantity)) return;
      const updatedQuantity = Number((quantity + 1).toFixed(6));
      onChange(
        items.map((item) =>
          item.localId === selected.localId
            ? { ...item, quantity: updatedQuantity }
            : item,
        ),
      );
      return;
    }
    const newItem = {
      localId: crypto.randomUUID(),
      itemId: product._id,
      description: product.name,
      quantity: 1,
      unit: product.unit,
      rate: product.rate,
      discountRate: 0,
      taxRate: product.taxRate ?? 0,
      hsnSacCode: product.hsnSacCode ?? "",
      additionalFields: {},
    };
    onChange([...items, newItem]);
  }
  // Decrease Product Quantity
  function handleDecrease(productId) {
    const selected = getSelectedItem(productId);
    if (!selected) return;
    const quantity = Number(selected.quantity);
    if (!Number.isFinite(quantity)) return;
    if (quantity <= 1) {
      onChange(
        items.filter((item) => item.localId !== selected.localId),
      );
      return;
    }
    const updatedQuantity = Number((quantity - 1).toFixed(6));
    onChange(
      items.map((item) =>
        item.localId === selected.localId
          ? { ...item, quantity: updatedQuantity }
          : item,
      ),
    );
  }
  // Close Product Selection
  function handleClose() {
    setSearch("");
    onClose();
  }
  // Frontend UI
  return (
    <>
      <Modal
        show={show}
        onHide={handleClose}
        centered
        scrollable
        className="invoice-product-modal"
        aria-labelledby="invoice-product-title"
      >
        <Modal.Header closeButton>
          <Modal.Title id="invoice-product-title">
            Choose Product
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {/* Product Search */}
          <div className="invoice-product-search">
            <FiSearch size={19} aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search products or services..."
              aria-label="Search products or services"
            />
          </div>
          {/* Product List */}
          <div className="invoice-product-list">
            {filteredProducts.length === 0 ? (
              <div className="invoice-product-empty">
                <FiPackage size={34} aria-hidden="true" />
                <p>
                  {currency
                    ? `No matching products found in ${currency}`
                    : "Invoice currency is not available"}
                </p>
              </div>
            ) : (
              filteredProducts.map((product) => {
                const selected = getSelectedItem(product._id);
                const quantity = getSelectedQuantity(product._id);
                const rate = selected?.rate ?? product.rate;
                return (
                  <div
                    key={product._id}
                    className="invoice-product-card"
                  >
                    {/* Product Information */}
                    <div className="invoice-product-details">
                      <div className="invoice-product-icon">
                        <FiPackage size={21} aria-hidden="true" />
                      </div>
                      <div className="invoice-product-info">
                        <h3>{product.name}</h3>
                        {product.description && (
                          <p>{product.description}</p>
                        )}
                      </div>
                      <strong className="invoice-product-rate">
                        {formatRate(rate)}
                      </strong>
                    </div>
                    {/* Product Quantity */}
                    <div className="invoice-product-bottom">
                      <div className="invoice-product-meta">
                        <span>Unit: {selected?.unit ?? product.unit}</span>
                        <span>
                          Tax: {selected?.taxRate ?? product.taxRate ?? 0}%
                        </span>
                      </div>
                      <div className="invoice-product-quantity">
                        <button
                          type="button"
                          disabled={!selected}
                          onClick={() => handleDecrease(product._id)}
                          aria-label={`Decrease ${product.name} quantity`}
                        >
                          <FiMinus size={16} />
                        </button>
                        <span>{quantity}</span>
                        <button
                          type="button"
                          onClick={() => handleIncrease(product)}
                          aria-label={`Increase ${product.name} quantity`}
                        >
                          <FiPlus size={16} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </Modal.Body>
        <Modal.Footer>
          <button
            type="button"
            className="invoice-product-done"
            onClick={handleClose}
          >
            Done
          </button>
        </Modal.Footer>
      </Modal>
    </>
  );
}
export default InvoiceItemSelector;