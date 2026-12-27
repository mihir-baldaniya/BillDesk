// Utilities
import { formatCurrency } from "../utils/invoiceCalculation";

// Styles
import "../styles/ClassicTemplate.css";

// Format Date
function formatDate(date) {
  if (!date) return "—";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

// Format Business Field Name
function formatLabel(name) {
  return name.replace(/([A-Z])/g, " $1");
}

function ClassicTemplate({
  invoice,
  business = {},
  items = [],
  totals = {},
}) {
  const client = invoice.clientInfo ?? {};
  const currency = invoice.currency ?? "INR";
  const showTax = invoice.taxMode !== "none";

  // Format Monetary Values
  function money(amount) {
    if (Number.isFinite(amount) === false) return "—";

    return formatCurrency(amount, currency);
  }

  // Business Address
  const businessAddress = [
    business.address,
    business.city,
    business.state,
    business.country,
  ].filter(Boolean).join(", ");

  // Client Address
  const clientAddress = [
    client.address,
    client.state,
  ].filter(Boolean).join(", ");

  // Payment Information
  const paymentDetails = [
    { label: "UPI ID", value: business.upiId },
    { label: "Bank Name", value: business.bankName },
    { label: "Account Number", value: business.accountNumber },
    { label: "IFSC / SWIFT", value: business.ifscSwiftCode },
  ].filter((field) => Boolean(field.value));

  return (
    <article
      className={`classic-template classic-paper-${invoice.paperSize ?? "A4"}`}
    >
      {/* Business and Invoice Information */}
      <header className="classic-template-header">
        <div className="classic-business">
          {business.businessLogo ? (
            <img
              className="classic-business-logo"
              src={business.businessLogo}
              alt="Business logo"
            />
          ) : null}

          <h2>{business.businessName ?? "Your Business"}</h2>

          <p>{businessAddress}</p>
          <p>{business.phone}</p>
          <p>{business.email}</p>

          {business.taxNumber ? (
            <p>
              {business.taxLabel || "Tax No."}: {business.taxNumber}
            </p>
          ) : null}
        </div>

        <div className="classic-invoice-info">
          <h1>INVOICE</h1>

          <p>
            Invoice No.:
            <strong>{invoice.invoiceNumber || "Draft"}</strong>
          </p>

          <p>
            Date:
            <strong>{formatDate(invoice.invoiceDate)}</strong>
          </p>

          {invoice.dueDate ? (
            <p>
              Due Date:
              <strong>{formatDate(invoice.dueDate)}</strong>
            </p>
          ) : null}
        </div>
      </header>

      {/* Customer Information */}
      <section className="classic-client">
        <span className="classic-section-label">Bill To</span>

        <h3>
          {client.isWalkIn
            ? "Walk-in Customer"
            : client.name || "Customer Name"}
        </h3>

        <p>{clientAddress}</p>
        <p>{client.phone}</p>
        <p>{client.email}</p>

        {client.taxNumber ? (
          <p>GSTIN / Tax No.: {client.taxNumber}</p>
        ) : null}

        {invoice.placeOfSupply ? (
          <p>Place of Supply: {invoice.placeOfSupply}</p>
        ) : null}
      </section>

      {/* Business-Specific Invoice Fields */}
      {Object.keys(invoice.additionalFields ?? {}).length > 0 ? (
        <section className="classic-business-fields">
          {Object.entries(invoice.additionalFields).map(([key, value]) =>
            value ? (
              <p key={key}>
                <strong>{formatLabel(key)}:</strong> {value}
              </p>
            ) : null,
          )}
        </section>
      ) : null}

      {/* Invoice Item Table */}
      <div className="classic-table-wrapper">
        <table className="classic-item-table">
          <thead>
            <tr>
              <th>Description</th>
              <th>Qty</th>
              <th className="classic-rate-column">Rate</th>

              {showTax ? (
                <th className="classic-tax-column">Tax %</th>
              ) : null}

              <th>Amount</th>
            </tr>
          </thead>

          <tbody>
            {items.map((item, index) => (
              <tr key={item.localId ?? item._id ?? index}>
                <td>
                  <strong>{item.description || "Item Description"}</strong>

                  {item.hsnSacCode ? (
                    <small>HSN/SAC: {item.hsnSacCode}</small>
                  ) : null}

                  {item.discountRate > 0 ? (
                    <small>
                      Discount: {item.discountRate / 100}%
                    </small>
                  ) : null}

                  {Object.entries(item.additionalFields ?? {}).map(
                    ([key, value]) =>
                      value ? (
                        <small key={key}>
                          {formatLabel(key)}: {value}
                        </small>
                      ) : null,
                  )}

                  {/* Compact Receipt Information */}
                  <small className="classic-thermal-details">
                    Rate: {money(item.rate)}
                    {showTax ? ` · Tax: ${item.taxRate / 100}%` : ""}
                  </small>
                </td>

                <td>
                  {item.quantity} {item.unit}
                </td>

                <td className="classic-rate-column">
                  {money(item.rate)}
                </td>

                {showTax ? (
                  <td className="classic-tax-column">
                    {item.taxRate / 100}%
                  </td>
                ) : null}

                <td className="classic-item-amount">
                  {money(item.lineTotal)}
                </td>
              </tr>
            ))}

            {items.length === 0 ? (
              <tr>
                <td colSpan={showTax ? 5 : 4} className="classic-empty">
                  No items added
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      {/* Invoice Total */}
      <section className="classic-totals">
        <div className="classic-total-row">
          <span>Subtotal</span>
          <strong>{money(totals.subtotal)}</strong>
        </div>

        {totals.discount > 0 ? (
          <div className="classic-total-row">
            <span>Discount</span>
            <strong>-{money(totals.discount)}</strong>
          </div>
        ) : null}

        {showTax ? (
          <div className="classic-total-row">
            <span>Taxable Amount</span>
            <strong>{money(totals.taxableAmount)}</strong>
          </div>
        ) : null}

        {invoice.taxMode === "cgst-sgst" ? (
          <>
            <div className="classic-total-row">
              <span>CGST</span>
              <strong>{money(totals.cgst)}</strong>
            </div>

            <div className="classic-total-row">
              <span>SGST</span>
              <strong>{money(totals.sgst)}</strong>
            </div>
          </>
        ) : null}

        {invoice.taxMode === "igst" ? (
          <div className="classic-total-row">
            <span>IGST</span>
            <strong>{money(totals.igst)}</strong>
          </div>
        ) : null}

        <div className="classic-grand-total">
          <strong>TOTAL</strong>
          <strong>{money(totals.total)}</strong>
        </div>
      </section>

      {/* Payment Details */}
      {paymentDetails.length > 0 ? (
        <section className="classic-payment">
          <h4>Payment Details</h4>

          {paymentDetails.map((field) => (
            <p key={field.label}>
              <span>{field.label}: </span>
              <strong>{field.value}</strong>
            </p>
          ))}
        </section>
      ) : null}

      {/* Invoice Notes */}
      {invoice.notes ? (
        <section className="classic-notes">
          <h4>Notes</h4>
          <p>{invoice.notes}</p>
        </section>
      ) : null}

      {/* Terms and Conditions */}
      {invoice.termsAndConditions ? (
        <section className="classic-notes">
          <h4>Terms and Conditions</h4>
          <p>{invoice.termsAndConditions}</p>
        </section>
      ) : null}

      {/* Business Signature */}
      {business.signature ? (
        <section className="classic-signature">
          <img src={business.signature} alt="Authorized signature" />
          <span>Authorized Signature</span>
        </section>
      ) : null}

      {/* Invoice Footer */}
      <footer className="classic-template-footer">
        <p>Thank you for your business!</p>

        <div className="classic-footer-info">
          <span>{invoice.invoiceNumber || "Draft"}</span>
          <span>BillQuick</span>
        </div>
      </footer>
    </article>
  );
}

export default ClassicTemplate;