// Imports
import { FiCheck } from "react-icons/fi";
import "../styles/InvoiceTemplateSelector.css";
// Invoice Template Thumbnail
function TemplateThumbnail({ template }) {
  return (
    <div
      className={`invoice-thumbnail invoice-thumbnail-${template.key}`}
      aria-hidden="true"
    >
      {/* Invoice Header */}
      <div className="invoice-thumbnail-header">
        <span className="invoice-thumbnail-brand">Business Co.</span>
        <strong className="invoice-thumbnail-title">INVOICE</strong>
      </div>

      {/* Invoice Information */}
      <div className="invoice-thumbnail-meta">
        <span>INVOICE-2026-000001</span>
        <span>27 Dec 2026</span>
      </div>

      {/* Customer Information */}
      <div className="invoice-thumbnail-client">
        <small>Bill To</small>
        <strong>ABC Company</strong>
        <span>Gujarat, India</span>
      </div>

      {/* Invoice Items */}
      <table className="invoice-thumbnail-table">
        <thead>
          <tr>
            <th>Description</th>
            <th>Amount</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Product A</td>
            <td>₹5,000</td>
          </tr>
          <tr>
            <td>Product B</td>
            <td>₹5,000</td>
          </tr>
          <tr>
            <td>Product C</td>
            <td>₹2,500</td>
          </tr>
        </tbody>
      </table>

      {/* Invoice Total */}
      <div className="invoice-thumbnail-total">
        <span>Total</span>
        <strong>₹12,500</strong>
      </div>

      {/* Invoice Footer */}
      <div className="invoice-thumbnail-footer">
        Thank you for your business.
      </div>
    </div>
  );
}

// Invoice Template Selector
function InvoiceTemplateSelector({
  invoiceTemplates = [],
  selectedTemplate,
  onSelect,
}) {
  return (
    <fieldset className="invoice-template-selector">
      <legend className="invoice-setup-heading">
        Choose your invoice template
      </legend>

      <p className="invoice-setup-description">
        Select a design that suits your business.
      </p>

      {/* Available Templates */}
      <div className="invoice-template-grid">
        {invoiceTemplates.map((template) => {
          const selected = selectedTemplate === template.key;

          return (
            <label
              key={template.key}
              className={`invoice-template-card ${selected ? "selected" : ""}`}
            >
              {/* Template Selection */}
              <input
                type="radio"
                name="invoiceTemplate"
                value={template.key}
                checked={selected}
                onChange={() => onSelect(template.key)}
                className="invoice-template-radio"
              />

              {/* Selection Indicator */}
              {selected ? (
                <span className="invoice-template-check">
                  <FiCheck size={12} />
                </span>
              ) : null}

              {/* Template Preview */}
              <TemplateThumbnail template={template} />

              {/* Template Name */}
              <span className="invoice-template-name">
                {template.name}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export default InvoiceTemplateSelector;