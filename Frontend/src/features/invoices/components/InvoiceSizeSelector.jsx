// Imports
import {
  FiMaximize2,
  FiFileText,
  FiSmartphone,
  FiPrinter,
  FiCheckCircle,
} from "react-icons/fi";

// Styles
import "../styles/InvoiceSizeSelector.css";

// Invoice Size Options
const sizeOptions = [
  {
    key: "full",
    name: "Full",
    icon: FiMaximize2,
  },
  {
    key: "a4",
    name: "A4",
    icon: FiFileText,
  },
  {
    key: "long",
    name: "Long",
    icon: FiPrinter,
  },
];

// Invoice Size Selector
function InvoiceSizeSelector({
  value = "a4",
  paperSize = "A4",
  onChange,
}) {
  // Select Invoice Layout
  function handleSelect(layout) {
    let selectedPaperSize = "A4";

    if (layout === "long") {
      selectedPaperSize = paperSize === "58mm" ? "58mm" : "80mm";
    }

    onChange("documentLayout", layout);
    onChange("paperSize", selectedPaperSize);
  }

  return (
    <section className="invoice-size-section">
      <h3 className="invoice-size-heading">Invoice Size</h3>

      {/* Invoice Size Options */}
      <div className="invoice-size-grid">
        {sizeOptions.map((size) => {
          const Icon = size.icon;
          const selected = value === size.key;

          return (
            <button
              key={size.key}
              type="button"
              className={`invoice-size-card ${
                selected ? "selected" : ""
              }`}
              aria-pressed={selected}
              onClick={() => handleSelect(size.key)}
            >
              <Icon className="invoice-size-icon" />

              <span className="invoice-size-name">
                {size.name}
              </span>

              {selected ? (
                <FiCheckCircle className="invoice-size-check" />
              ) : null}
            </button>
          );
        })}
      </div>

      {/* Thermal Receipt Width */}
      {value === "long" ? (
        <div className="invoice-size-thermal">
          <label>Receipt Width</label>

          <div className="invoice-size-width-options">
            {["58mm", "80mm"].map((size) => (
              <button
                key={size}
                type="button"
                className={`invoice-size-width-btn ${
                  paperSize === size ? "selected" : ""
                }`}
                aria-pressed={paperSize === size}
                onClick={() => onChange("paperSize", size)}
              >
                {size}
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}

export default InvoiceSizeSelector;