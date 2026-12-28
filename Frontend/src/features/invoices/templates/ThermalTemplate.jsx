// Utilities
import { formatCurrency } from "../utils/invoiceCalculation";

// Styles
import "../styles/ThermalTemplate.css";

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

// Prepare Invoice Total Rows
function getTotalRows(invoice, totals) {
  const rows = [
    { label: "Subtotal", value: totals.subtotal },
  ];

  if (totals.discountAmount > 0) {
    rows.push({
      label: "Discount",
      value: totals.discountAmount,
      discount: true,
    });
  }

  if (invoice.taxMode !== "none") {
    if (invoice.taxPricing === "inclusive") {
      rows.push({
        label: "Taxable Amount",
        value: totals.taxableAmount,
      });
    }
  }

  if (invoice.taxMode === "cgst-sgst") {
    rows.push(
      { label: "CGST", value: totals.cgstAmount },
      { label: "SGST", value: totals.sgstAmount },
    );
  }

  if (invoice.taxMode === "igst") {
    rows.push({
      label: "IGST",
      value: totals.igstAmount,
    });
  }

  return rows;
}

// Thermal Invoice Template
function ThermalTemplate({
  invoice,
  business,
  items = [],
  totals = {},
}) {
  const currency = invoice.currency ?? "INR";
  const client = invoice.clientInfo ?? {};
  const paperSize = invoice.paperSize === "58mm" ? "58mm" : "80mm";

  // Format Monetary Values
  function money(value) {
    return formatCurrency(value ?? 0, currency);
  }

  // Payment Information
  const paymentFields = [
    { label: "UPI", value: business.upiId },
    { label: "Bank", value: business.bankName },
    { label: "A/C", value: business.accountNumber },
    { label: "IFSC / SWIFT", value: business.ifscSwiftCode },
  ].filter((field) => Boolean(field.value));

  // Invoice Total Rows
  const totalRows = getTotalRows(invoice, totals);

  return (
    <article className={`thermal-invoice thermal-invoice-${paperSize}`}>
      {/* Business Information */}
      <header className="thermal-header">
        {business.businessLogo ? (
          <img
            className="thermal-logo"
            src={business.businessLogo}
            alt="Business logo"
            referrerPolicy="no-referrer"
          />
        ) : null}

        <h2>{business.businessName}</h2>

        <p>{getAddress(business)}</p>

        {business.phone ? (
          <p>Phone: {business.phone}</p>
        ) : null}

        {business.email ? <p>{business.email}</p> : null}

        {business.taxNumber ? (
          <p>
            {business.taxLabel ? business.taxLabel : "Tax No."}:{" "}
            {business.taxNumber}
          </p>
        ) : null}
      </header>

      {/* Invoice Information */}
      <section className="thermal-information">
        <h1>{invoice.documentLabel ?? "Invoice"}</h1>

        <div className="thermal-row">
          <span>Invoice No.</span>
          <span>
            {invoice.invoiceNumber
              ? invoice.invoiceNumber
              : "Assigned on save"}
          </span>
        </div>

        <div className="thermal-row">
          <span>Date</span>
          <span>{formatDate(invoice.invoiceDate)}</span>
        </div>

        {invoice.dueDate ? (
          <div className="thermal-row">
            <span>Due Date</span>
            <span>{formatDate(invoice.dueDate)}</span>
          </div>
        ) : null}
      </section>

      {/* Customer Information */}
      <section className="thermal-client">
        <p>
          <strong>Bill To: </strong>
          {client.name
            ? client.name
            : client.isWalkIn
              ? "Walk-in Customer"
              : "—"}
        </p>

        <p>{getAddress(client)}</p>

        {client.phone ? <p>{client.phone}</p> : null}
        {client.email ? <p>{client.email}</p> : null}

        {client.taxNumber ? (
          <p>Tax No: {client.taxNumber}</p>
        ) : null}

        {invoice.placeOfSupply ? (
          <p>Place of Supply: {invoice.placeOfSupply}</p>
        ) : null}
      </section>

      {/* Items and Services */}
      <section className="thermal-items">
        <div className="thermal-row thermal-table-header">
          <strong>ITEM</strong>
          <strong>AMOUNT</strong>
        </div>

        {items.map((item, index) => (
          <div
            className="thermal-item"
            key={item.localId ?? item._id ?? index}
          >
            <div className="thermal-row">
              <strong>{item.description}</strong>
              <strong>{money(item.subtotal)}</strong>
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
          <p className="thermal-empty">No items added</p>
        ) : null}
      </section>

      {/* Invoice Summary */}
      <section className="thermal-summary">
        {totalRows.map((row) => (
          <div className="thermal-row" key={row.label}>
            <span>{row.label}</span>
            <span>
              {row.discount ? "-" : ""}
              {money(row.value)}
            </span>
          </div>
        ))}

        {invoice.taxMode !== "none" ? (
          <div className="thermal-row thermal-tax-pricing">
            <span>Tax Pricing</span>
            <span>{invoice.taxPricing}</span>
          </div>
        ) : null}
      </section>

      {/* Grand Total */}
      <div className="thermal-row thermal-grand-total">
        <strong>TOTAL</strong>
        <strong>{money(totals.totalAmount ?? totals.total)}</strong>
      </div>

      {/* Additional Information */}
      {Object.entries(invoice.additionalFields ?? {}).map(
        ([key, value]) => (
          <p className="thermal-extra" key={key}>
            {key}: {value}
          </p>
        ),
      )}

      {/* Payment Details */}
      {paymentFields.length > 0 ? (
        <section className="thermal-payment">
          <h3>Payment Details</h3>

          {paymentFields.map((field) => (
            <p key={field.label}>
              {field.label}: {field.value}
            </p>
          ))}
        </section>
      ) : null}

      {/* Notes */}
      {invoice.notes ? (
        <section className="thermal-notes">
          <h3>Notes</h3>
          <p>{invoice.notes}</p>
        </section>
      ) : null}

      {/* Terms and Conditions */}
      {invoice.termsAndConditions ? (
        <section className="thermal-notes">
          <h3>Terms & Conditions</h3>
          <p>{invoice.termsAndConditions}</p>
        </section>
      ) : null}

      {/* Authorized Signature */}
      {business.signature ? (
        <div className="thermal-signature">
          <img
            src={business.signature}
            alt="Authorized signature"
            referrerPolicy="no-referrer"
          />
          <p>Authorized Signature</p>
        </div>
      ) : null}

      {/* Receipt Footer */}
      <footer className="thermal-footer">
        <p>Thank you for your business!</p>
      </footer>
    </article>
  );
}

export default ThermalTemplate;