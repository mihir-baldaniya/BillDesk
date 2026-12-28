// Styles
import "../styles/InvoiceForm.css";

// Tax Options
const taxModes = [
  { value: "none", label: "Non-GST" },
  { value: "cgst-sgst", label: "CGST + SGST" },
  { value: "igst", label: "IGST" },
];

const taxPricingOptions = [
  { value: "exclusive", label: "Tax Exclusive" },
  { value: "inclusive", label: "Tax Inclusive" },
];

function InvoiceForm({
  invoice,
  currencies = [],
  languages = [],
  invoiceTemplates = [],
  onChange,
}) {
  // Update Invoice Field
  function handleChange(event) {
    const { name, value } = event.target;
    onChange(name, value);
  }

  return (
    <div className="invoice-form">
      {/* Basic Invoice Information */}
      <section className="invoice-form-section">
        <h3>Invoice Information</h3>

        <div className="invoice-form-grid">
          {/* Invoice Number */}
          <label className="invoice-form-field">
            <span>Invoice Number</span>
            <input
              type="text"
              value={invoice.invoiceNumber ?? "Auto-generated on save"}
              readOnly
            />
          </label>

          {/* Invoice Template */}
          <label className="invoice-form-field">
            <span>Invoice Template</span>
            <select
              name="template"
              value={invoice.template}
              onChange={handleChange}
            >
              {invoiceTemplates.map((template) => (
                <option key={template.key} value={template.key}>
                  {template.name}
                </option>
              ))}
            </select>
          </label>

          {/* Invoice Date */}
          <label className="invoice-form-field">
            <span>Invoice Date *</span>
            <input
              type="date"
              name="invoiceDate"
              value={invoice.invoiceDate}
              onChange={handleChange}
              required
            />
          </label>

          {/* Due Date */}
          <label className="invoice-form-field">
            <span>Due Date</span>
            <input
              type="date"
              name="dueDate"
              min={invoice.invoiceDate}
              value={invoice.dueDate ?? ""}
              onChange={handleChange}
            />
          </label>

          {/* Currency */}
          <label className="invoice-form-field">
            <span>Currency</span>
            <select
              name="currency"
              value={invoice.currency}
              onChange={handleChange}
            >
              {currencies.map((currency) => (
                <option key={currency.code} value={currency.code}>
                  {currency.code} - {currency.name}
                </option>
              ))}
            </select>
          </label>

          {/* Invoice Language */}
          <label className="invoice-form-field">
            <span>Invoice Language</span>
            <select
              name="language"
              value={invoice.language}
              onChange={handleChange}
            >
              {languages.map((language) => (
                <option key={language.code} value={language.code}>
                  {language.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Invoice Paper Size */}
        <fieldset className="invoice-form-options">
          <legend>Paper Size</legend>

          <div className="invoice-form-option-group">
            {["A4", "58mm", "80mm"].map((size) => (
              <label
                key={size}
                className={`invoice-form-option ${
                  invoice.paperSize === size ? "selected" : ""
                }`}
              >
                <input
                  type="radio"
                  name="paperSize"
                  value={size}
                  checked={invoice.paperSize === size}
                  onChange={handleChange}
                />
                {size}
              </label>
            ))}
          </div>
        </fieldset>
      </section>

      {/* Tax Information */}
      <section className="invoice-form-section">
        <h3>Tax Information</h3>

        <fieldset className="invoice-form-options">
          <legend>Tax Mode</legend>

          <div className="invoice-form-option-group">
            {taxModes.map((mode) => (
              <label
                key={mode.value}
                className={`invoice-form-option ${
                  invoice.taxMode === mode.value ? "selected" : ""
                }`}
              >
                <input
                  type="radio"
                  name="taxMode"
                  value={mode.value}
                  checked={invoice.taxMode === mode.value}
                  onChange={handleChange}
                />
                {mode.label}
              </label>
            ))}
          </div>
        </fieldset>

        {/* GST Fields */}
        {invoice.taxMode !== "none" ? (
          <>
            <fieldset className="invoice-form-options">
              <legend>Tax Pricing</legend>

              <div className="invoice-form-option-group">
                {taxPricingOptions.map((option) => (
                  <label
                    key={option.value}
                    className={`invoice-form-option ${
                      invoice.taxPricing === option.value ? "selected" : ""
                    }`}
                  >
                    <input
                      type="radio"
                      name="taxPricing"
                      value={option.value}
                      checked={invoice.taxPricing === option.value}
                      onChange={handleChange}
                    />
                    {option.label}
                  </label>
                ))}
              </div>
            </fieldset>

            <label className="invoice-form-field">
              <span>Place of Supply</span>
              <input
                type="text"
                name="placeOfSupply"
                placeholder="Enter state"
                value={invoice.placeOfSupply ?? ""}
                onChange={handleChange}
              />
            </label>
          </>
        ) : null}
      </section>

      {/* Additional Information */}
      <section className="invoice-form-section">
        <h3>Additional Information</h3>

        <label className="invoice-form-field">
          <span>Notes (Optional)</span>
          <textarea
            name="notes"
            placeholder="Enter invoice notes..."
            rows={3}
            value={invoice.notes ?? ""}
            onChange={handleChange}
          />
        </label>

        <label className="invoice-form-field">
          <span>Terms and Conditions (Optional)</span>
          <textarea
            name="termsAndConditions"
            placeholder="Enter payment terms..."
            rows={3}
            value={invoice.termsAndConditions ?? ""}
            onChange={handleChange}
          />
        </label>
      </section>
    </div>
  );
}

export default InvoiceForm;