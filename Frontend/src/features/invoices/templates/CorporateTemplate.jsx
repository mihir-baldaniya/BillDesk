// Utilities
import { formatCurrency } from "../utils/invoiceCalculation";

// Styles
import "../styles/CorporateTemplate.css";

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

function CorporateTemplate({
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

  // Client Address
  const clientAddress = [
    client.address,
    client.state,
  ].filter(Boolean).join(", ");

  // Payment Details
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
    <article className={`corporate-template corporate-paper-${paperSize}`}>
      {/* Business Header */}
      <header className="corporate-header">
        <div className="corporate-brand">
          {business.businessLogo ? (
            <img
              src={business.businessLogo}
              alt="Business logo"
            />
          ) : null}

          <div>
            <h2>{business.businessName ?? "Your Business"}</h2>
            <p>{business.city} {business.country}</p>
          </div>
        </div>

        <h1>INVOICE</h1>
      </header>

      {/* Invoice Reference Information */}
      <section className="corporate-reference">
        <div>
          <span>Invoice Number</span>
          <strong>
            {invoice.invoiceNumber ? invoice.invoiceNumber : "Draft"}
          </strong>
        </div>

        <div>
          <span>Invoice Date</span>
          <strong>{formatDate(invoice.invoiceDate)}</strong>
        </div>

        <div>
          <span>Due Date</span>
          <strong>{formatDate(invoice.dueDate)}</strong>
        </div>
      </section>

      {/* Supplier and Customer Information */}
      <section className="corporate-information">
        <div className="corporate-information-column">
          <span className="corporate-label">Supplier</span>
          <h3>{business.businessName ?? "Your Business"}</h3>

          <p>{businessAddress}</p>
          <p>{business.phone}</p>
          <p>{business.email}</p>

          {business.taxNumber ? (
            <p>
              {business.taxLabel ? business.taxLabel : "Tax No."}:
              {" "}{business.taxNumber}
            </p>
          ) : null}
        </div>

        <div className="corporate-information-column">
          <span className="corporate-label">Customer</span>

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
        </div>
      </section>

      {/* Business-Specific Information */}
      {Object.keys(invoice.additionalFields ?? {}).length > 0 ? (
        <section className="corporate-additional-fields">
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
      <table className="corporate-item-table">
        <thead>
          <tr>
            <th>No.</th>
            <th>Description</th>
            <th>Qty</th>

            {compact === false ? <th>Rate</th> : null}

            <th>Amount</th>
          </tr>
        </thead>

        <tbody>
          {items.map((item, index) => (
            <tr key={item.localId ?? item._id ?? index}>
              <td>{index + 1}</td>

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

              <td className="corporate-item-amount">
                {money(item.lineTotal)}
              </td>
            </tr>
          ))}

          {items.length === 0 ? (
            <tr>
              <td
                colSpan={compact ? 4 : 5}
                className="corporate-empty"
              >
                No items added
              </td>
            </tr>
          ) : null}
        </tbody>
      </table>

      {/* Payment Details and Invoice Totals */}
      <section className="corporate-summary">
        <div className="corporate-payment">
          {paymentDetails.length > 0 ? (
            <>
              <h4>Payment Information</h4>

              {paymentDetails.map((field) => (
                <div key={field.label}>
                  <span>{field.label}</span>
                  <strong>{field.value}</strong>
                </div>
              ))}
            </>
          ) : null}
        </div>

        <div className="corporate-totals">
          {totalRows.map((row) => (
            <div className="corporate-total-row" key={row.label}>
              <span>{row.label}</span>
              <strong>{money(row.amount)}</strong>
            </div>
          ))}

          <div className="corporate-grand-total">
            <span>TOTAL AMOUNT</span>
            <strong>{money(totals.total)}</strong>
          </div>
        </div>
      </section>

      {/* Notes, Terms and Signature */}
      <section className="corporate-document-end">
        <div className="corporate-document-notes">
          {invoice.notes ? (
            <div>
              <h4>Notes</h4>
              <p>{invoice.notes}</p>
            </div>
          ) : null}

          {invoice.termsAndConditions ? (
            <div>
              <h4>Terms and Conditions</h4>
              <p>{invoice.termsAndConditions}</p>
            </div>
          ) : null}
        </div>

        {business.signature ? (
          <div className="corporate-signature">
            <img
              src={business.signature}
              alt="Authorized signature"
            />
            <span>Authorized Signatory</span>
          </div>
        ) : null}
      </section>

      {/* Invoice Footer */}
      <footer className="corporate-footer">
        <span>
          {invoice.invoiceNumber ? invoice.invoiceNumber : "Draft"}
        </span>
        <span>Thank you for your business.</span>
        <span>BillQuick</span>
      </footer>
    </article>
  );
}

export default CorporateTemplate;