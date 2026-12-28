// Utilities
import { formatCurrency } from "../utils/invoiceCalculation";

// Styles
import "../styles/PlainTemplate.css";

// Format Address
function getAddress(details) {
  return [
    details.address,
    details.city,
    details.state,
    details.country,
  ]
    .filter(Boolean)
    .join(", ");
}

// Format Invoice Date
function formatDate(date) {
  return date ? String(date).slice(0, 10) : "";
}

// Plain Invoice Template
function PlainTemplate({
  invoice,
  business,
  items = [],
  totals = {},
  layout,
}) {
  const currency = invoice.currency ?? "INR";
  const client = invoice.clientInfo ?? {};
  const documentLayout = layout ?? invoice.documentLayout ?? "a4";

  // Format Money
  function money(value) {
    return formatCurrency(value ?? 0, currency);
  }

  // Prepare Invoice Total Rows
  const totalRows = [
    { label: "Subtotal", value: totals.subtotal },
    { label: "Discount", value: totals.discountAmount, discount: true },
    { label: "Taxable Amount", value: totals.taxableAmount },
    { label: "CGST", value: totals.cgstAmount },
    { label: "SGST", value: totals.sgstAmount },
    { label: "IGST", value: totals.igstAmount },
  ].filter((row) => (row.value ?? 0) > 0);

  return (
    <article className={`plain-invoice plain-invoice-${documentLayout}`}>
      {/* Business Information */}
      <header className="plain-invoice-header">
        {business.businessLogo ? (
          <img
            className="plain-invoice-logo"
            src={business.businessLogo}
            alt="Business logo"
            referrerPolicy="no-referrer"
          />
        ) : null}

        <h2>{business.businessName}</h2>

        <p>{getAddress(business)}</p>
        {business.phone ? <p>{business.phone}</p> : null}
        {business.email ? <p>{business.email}</p> : null}

        {business.taxNumber ? (
          <p>
            {business.taxLabel ?? "Tax No."}: {business.taxNumber}
          </p>
        ) : null}
      </header>

      {/* Invoice Identification */}
      <section className="plain-invoice-information">
        <h1>{invoice.documentLabel ?? "Invoice"}</h1>

        <div className="plain-invoice-row">
          <span>Invoice No.</span>
          <strong>{invoice.invoiceNumber || "Assigned on save"}</strong>
        </div>

        <div className="plain-invoice-row">
          <span>Date</span>
          <span>{formatDate(invoice.invoiceDate)}</span>
        </div>

        {invoice.dueDate ? (
          <div className="plain-invoice-row">
            <span>Due Date</span>
            <span>{formatDate(invoice.dueDate)}</span>
          </div>
        ) : null}
      </section>

      {/* Customer Information */}
      <section className="plain-invoice-client">
        <h3>Bill To</h3>

        <strong>
          {client.isWalkIn ? client.name || "Walk-in Customer" : client.name || "—"}
        </strong>

        {client.address ? <p>{getAddress(client)}</p> : null}
        {client.phone ? <p>{client.phone}</p> : null}
        {client.email ? <p>{client.email}</p> : null}
        {client.taxNumber ? <p>Tax No: {client.taxNumber}</p> : null}

        {invoice.placeOfSupply ? (
          <p>Place of Supply: {invoice.placeOfSupply}</p>
        ) : null}
      </section>

      {/* Invoice Items */}
      <section className="plain-invoice-items">
        <div className="plain-invoice-row plain-invoice-table-header">
          <strong>Description</strong>
          <strong>Amount</strong>
        </div>

        {items.map((item, index) => (
          <div
            className="plain-invoice-item"
            key={item.localId ?? item._id ?? index}
          >
            <div className="plain-invoice-row">
              <strong>{item.description}</strong>
              <strong>{money(item.totalAmount ?? item.lineTotal)}</strong>
            </div>

            <p>
              {item.quantity} {item.unit} × {money(item.rate)}
            </p>

            {item.discountRate > 0 ? (
              <p>Discount: {item.discountRate / 100}%</p>
            ) : null}

            {invoice.taxMode !== "none" ? (
              <p>Tax: {(item.taxRate ?? 0) / 100}%</p>
            ) : null}

            {item.hsnSacCode ? (
              <p>HSN/SAC: {item.hsnSacCode}</p>
            ) : null}

            {Object.entries(item.additionalFields ?? {}).map(
              ([key, value]) => (
                <p key={key}>{key}: {value}</p>
              ),
            )}
          </div>
        ))}

        {items.length === 0 ? (
          <p className="plain-invoice-empty">No items added</p>
        ) : null}
      </section>

      {/* Invoice Totals */}
      <section className="plain-invoice-totals">
        {totalRows.map((row) => (
          <div className="plain-invoice-row" key={row.label}>
            <span>{row.label}</span>
            <span>
              {row.discount ? "-" : ""}
              {money(row.value)}
            </span>
          </div>
        ))}

        <div className="plain-invoice-row plain-invoice-grand-total">
          <strong>Total Amount</strong>
          <strong>{money(totals.totalAmount ?? totals.total)}</strong>
        </div>
      </section>

      {/* Additional Invoice Information */}
      {Object.entries(invoice.additionalFields ?? {}).map(
        ([key, value]) => (
          <p className="plain-invoice-extra" key={key}>
            {key}: {value}
          </p>
        ),
      )}

      {/* Payment Information */}
      <section className="plain-invoice-payment">
        {business.upiId ? <p>UPI: {business.upiId}</p> : null}
        {business.bankName ? <p>Bank: {business.bankName}</p> : null}

        {business.accountNumber ? (
          <p>Account No: {business.accountNumber}</p>
        ) : null}

        {business.ifscSwiftCode ? (
          <p>IFSC / SWIFT: {business.ifscSwiftCode}</p>
        ) : null}
      </section>

      {/* Notes and Terms */}
      {invoice.notes ? (
        <section className="plain-invoice-notes">
          <h3>Notes</h3>
          <p>{invoice.notes}</p>
        </section>
      ) : null}

      {invoice.termsAndConditions ? (
        <section className="plain-invoice-notes">
          <h3>Terms & Conditions</h3>
          <p>{invoice.termsAndConditions}</p>
        </section>
      ) : null}

      {/* Business Signature */}
      {business.signature ? (
        <div className="plain-invoice-signature">
          <img
            src={business.signature}
            alt="Authorized signature"
            referrerPolicy="no-referrer"
          />
          <p>Authorized Signature</p>
        </div>
      ) : null}
    </article>
  );
}

export default PlainTemplate;