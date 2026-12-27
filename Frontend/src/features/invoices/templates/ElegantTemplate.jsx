// Utilities
import { formatCurrency } from "../utils/invoiceCalculation";

// Styles
import "../styles/ElegantTemplate.css";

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

// Format Additional Field Label
function formatLabel(name) {
  return name.replace(/([A-Z])/g, " $1");
}

function ElegantTemplate({
  invoice,
  business = {},
  items = [],
  totals = {},
}) {
  const client = invoice.clientInfo ?? {};
  const currency = invoice.currency ?? "INR";
  const paperSize = invoice.paperSize ?? "A4";
  const compact = paperSize !== "A4";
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

  // Customer Address
  const clientAddress = [
    client.address,
    client.state,
  ].filter(Boolean).join(", ");

  // Payment Information
  const paymentDetails = [
    { label: "Bank Name", value: business.bankName },
    { label: "Account Number", value: business.accountNumber },
    { label: "IFSC / SWIFT", value: business.ifscSwiftCode },
    { label: "UPI ID", value: business.upiId },
  ].filter((field) => Boolean(field.value));

  // Invoice Calculation Rows
  const totalRows = [
    { label: "Subtotal", amount: totals.subtotal },
  ];

  if (totals.discount > 0) {
    totalRows.push({
      label: "Discount",
      amount: -totals.discount,
    });
  }

  if (showTax) {
    totalRows.push({
      label: "Taxable Amount",
      amount: totals.taxableAmount,
    });
  }

  if (invoice.taxMode === "cgst-sgst") {
    totalRows.push(
      { label: "CGST", amount: totals.cgst },
      { label: "SGST", amount: totals.sgst },
    );
  }

  if (invoice.taxMode === "igst") {
    totalRows.push({
      label: "IGST",
      amount: totals.igst,
    });
  }

  return (
    <article className={`elegant-template elegant-paper-${paperSize}`}>
      {/* Business Identity */}
      <header className="elegant-business-header">
        {business.businessLogo ? (
          <img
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
            {business.taxLabel ? business.taxLabel : "Tax No."}:
            {" "}{business.taxNumber}
          </p>
        ) : null}
      </header>

      {/* Invoice Heading */}
      <div className="elegant-invoice-heading">
        <span />
        <h1>Invoice</h1>
        <span />
      </div>

      {/* Invoice Reference */}
      <section className="elegant-invoice-reference">
        <div>
          <span>Invoice Number</span>
          <strong>
            {invoice.invoiceNumber ? invoice.invoiceNumber : "Draft"}
          </strong>
        </div>

        <div>
          <span>Issued On</span>
          <strong>{formatDate(invoice.invoiceDate)}</strong>
        </div>

        <div>
          <span>Due Date</span>
          <strong>{formatDate(invoice.dueDate)}</strong>
        </div>
      </section>

      {/* Customer Information */}
      <section className="elegant-client">
        <span className="elegant-label">Bill To</span>

        <h3>
          {client.isWalkIn
            ? "Walk-in Customer"
            : client.name ? client.name : "Customer Name"}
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

      {/* Business-Specific Information */}
      {Object.keys(invoice.additionalFields ?? {}).length > 0 ? (
        <section className="elegant-additional-fields">
          {Object.entries(invoice.additionalFields).map(
            ([key, value]) =>
              value ? (
                <div key={key}>
                  <span>{formatLabel(key)}</span>
                  <strong>{value}</strong>
                </div>
              ) : null,
          )}
        </section>
      ) : null}

      {/* Invoice Items */}
      <table className="elegant-item-table">
        <thead>
          <tr>
            <th>Description</th>
            <th>Qty</th>

            {compact === false ? <th>Rate</th> : null}

            <th>Amount</th>
          </tr>
        </thead>

        <tbody>
          {items.map((item, index) => (
            <tr key={item.localId ?? item._id ?? index}>
              <td>
                <strong>
                  {item.description ? item.description : "Item"}
                </strong>

                {item.hsnSacCode ? (
                  <small>HSN/SAC: {item.hsnSacCode}</small>
                ) : null}

                {item.discountRate > 0 ? (
                  <small>
                    Discount: {item.discountRate / 100}%
                  </small>
                ) : null}

                {showTax ? (
                  <small>Tax: {(item.taxRate ?? 0) / 100}%</small>
                ) : null}

                {compact ? (
                  <small>Rate: {money(item.rate)}</small>
                ) : null}

                {Object.entries(item.additionalFields ?? {}).map(
                  ([key, value]) =>
                    value ? (
                      <small key={key}>
                        {formatLabel(key)}: {value}
                      </small>
                    ) : null,
                )}
              </td>

              <td>
                {item.quantity} {item.unit}
              </td>

              {compact === false ? (
                <td>{money(item.rate)}</td>
              ) : null}

              <td>{money(item.lineTotal)}</td>
            </tr>
          ))}

          {items.length === 0 ? (
            <tr>
              <td
                colSpan={compact ? 3 : 4}
                className="elegant-empty"
              >
                No items added
              </td>
            </tr>
          ) : null}
        </tbody>
      </table>

      {/* Invoice Calculation */}
      <section className="elegant-totals">
        {totalRows.map((row) => (
          <div className="elegant-total-row" key={row.label}>
            <span>{row.label}</span>
            <strong>{money(row.amount)}</strong>
          </div>
        ))}
      </section>

      {/* Final Invoice Amount */}
      <section className="elegant-grand-total">
        <span>Total Amount</span>
        <strong>{money(totals.total)}</strong>
      </section>

      {/* Payment Information */}
      {paymentDetails.length > 0 ? (
        <section className="elegant-payment">
          <h4>Payment Details</h4>

          {paymentDetails.map((field) => (
            <p key={field.label}>
              {field.label}: <strong>{field.value}</strong>
            </p>
          ))}
        </section>
      ) : null}

      {/* Notes */}
      {invoice.notes ? (
        <section className="elegant-notes">
          <h4>Notes</h4>
          <p>{invoice.notes}</p>
        </section>
      ) : null}

      {/* Terms and Conditions */}
      {invoice.termsAndConditions ? (
        <section className="elegant-notes">
          <h4>Terms and Conditions</h4>
          <p>{invoice.termsAndConditions}</p>
        </section>
      ) : null}

      {/* Business Signature */}
      {business.signature ? (
        <section className="elegant-signature">
          <img
            src={business.signature}
            alt="Authorized signature"
          />
          <span>Authorized Signature</span>
        </section>
      ) : null}

      {/* Invoice Footer */}
      <footer className="elegant-footer">
        <p>Thank you for your business.</p>
        <span>BillQuick</span>
      </footer>
    </article>
  );
}

export default ElegantTemplate;