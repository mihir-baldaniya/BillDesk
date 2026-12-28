// Components
import InvoiceSizeSelector from "./InvoiceSizeSelector";

// Styles
import "../styles/InvoiceForm.css";

// Invoice Form Component
function InvoiceForm({ invoice, onChange }) {
  // Handle Input Changes
  function handleChange(event) {
    const { name, value } = event.target;
    onChange(name, value);
  }

  // Get Selected Invoice Size
  const documentLayout =
    invoice.documentLayout ??
    (["58mm", "80mm"].includes(invoice.paperSize) ? "long" : "a4");

  return (
    <div className="invoice-form">
      {/* Invoice Details */}
      <section className="invoice-form-card">
        <h2 className="invoice-form-heading">Invoice Details</h2>

        <div className="invoice-form-grid">
          {/* Invoice Date */}
          <div className="invoice-form-field">
            <label htmlFor="invoiceDate">Invoice Date *</label>

            <input
              id="invoiceDate"
              type="date"
              name="invoiceDate"
              value={invoice.invoiceDate}
              onChange={handleChange}
              required
            />
          </div>

          {/* Due Date */}
          <div className="invoice-form-field">
            <label htmlFor="dueDate">Due Date</label>

            <input
              id="dueDate"
              type="date"
              name="dueDate"
              value={invoice.dueDate ?? ""}
              min={invoice.invoiceDate}
              onChange={handleChange}
            />
          </div>
        </div>

        {/* Compact Invoice Size Selector */}
        <InvoiceSizeSelector
          value={documentLayout}
          paperSize={invoice.paperSize}
          onChange={onChange}
        />
      </section>

      {/* Tax Settings */}
      <section className="invoice-form-card">
        <h2 className="invoice-form-heading">Tax Settings</h2>

        {/* Tax Mode */}
        <div className="invoice-form-field">
          <label htmlFor="taxMode">Tax Mode</label>

          <select
            id="taxMode"
            name="taxMode"
            value={invoice.taxMode}
            onChange={handleChange}
          >
            <option value="none">Non-GST</option>
            <option value="cgst-sgst">CGST + SGST</option>
            <option value="igst">IGST</option>
          </select>
        </div>

        {/* Additional GST Information */}
        {invoice.taxMode !== "none" ? (
          <div className="invoice-form-grid invoice-form-tax-grid">
            {/* Tax Pricing */}
            <div className="invoice-form-field">
              <label htmlFor="taxPricing">Tax Pricing</label>

              <select
                id="taxPricing"
                name="taxPricing"
                value={invoice.taxPricing}
                onChange={handleChange}
              >
                <option value="exclusive">Tax Exclusive</option>
                <option value="inclusive">Tax Inclusive</option>
              </select>
            </div>

            {/* Place of Supply */}
            <div className="invoice-form-field">
              <label htmlFor="placeOfSupply">Place of Supply</label>

              <input
                id="placeOfSupply"
                type="text"
                name="placeOfSupply"
                value={invoice.placeOfSupply ?? ""}
                onChange={handleChange}
                placeholder="Enter state"
                maxLength={500}
              />
            </div>
          </div>
        ) : null}
      </section>

      {/* Optional Notes and Terms */}
      <details className="invoice-form-card invoice-form-optional">
        <summary>Notes & Terms</summary>

        <div className="invoice-form-optional-content">
          {/* Invoice Notes */}
          <div className="invoice-form-field">
            <label htmlFor="notes">Notes</label>

            <textarea
              id="notes"
              name="notes"
              value={invoice.notes ?? ""}
              onChange={handleChange}
              placeholder="Add invoice notes"
              rows={3}
              maxLength={3000}
            />
          </div>

          {/* Terms and Conditions */}
          <div className="invoice-form-field">
            <label htmlFor="termsAndConditions">
              Terms & Conditions
            </label>

            <textarea
              id="termsAndConditions"
              name="termsAndConditions"
              value={invoice.termsAndConditions ?? ""}
              onChange={handleChange}
              placeholder="Add payment terms and conditions"
              rows={3}
              maxLength={3000}
            />
          </div>
        </div>
      </details>
    </div>
  );
}

// Export Component
export default InvoiceForm;