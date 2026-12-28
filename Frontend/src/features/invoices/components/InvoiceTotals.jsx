// Utilities
import { formatCurrency } from "../utils/invoiceCalculation";

// Styles
import "../styles/InvoiceTotals.css";

function InvoiceTotals({
  totals = {},
  currency = "INR",
  taxMode = "none",
  taxPricing = "exclusive",
}) {
  // Format Currency Amount
  function formatAmount(amount) {
    if (Number.isFinite(amount) === false) return "—";

    return formatCurrency(amount, currency);
  }

  return (
    <section className="invoice-totals-section">
      <h3>Invoice Summary</h3>

      <div className="invoice-totals-list">
        {/* Subtotal */}
        <div className="invoice-totals-row">
          <span>Subtotal</span>
          <strong>{formatAmount(totals.subtotal)}</strong>
        </div>

        {/* Discount */}
        <div className="invoice-totals-row">
          <span>Discount</span>
          <strong>
            {totals.discount > 0 ? "-" : ""}
            {formatAmount(totals.discount)}
          </strong>
        </div>

        {/* GST Calculation */}
        {taxMode !== "none" ? (
          <>
            <div className="invoice-totals-row">
              <span>Taxable Amount</span>
              <strong>{formatAmount(totals.taxableAmount)}</strong>
            </div>

            {/* CGST and SGST */}
            {taxMode === "cgst-sgst" ? (
              <>
                <div className="invoice-totals-row">
                  <span>CGST</span>
                  <strong>{formatAmount(totals.cgst)}</strong>
                </div>

                <div className="invoice-totals-row">
                  <span>SGST</span>
                  <strong>{formatAmount(totals.sgst)}</strong>
                </div>
              </>
            ) : null}

            {/* IGST */}
            {taxMode === "igst" ? (
              <div className="invoice-totals-row">
                <span>IGST</span>
                <strong>{formatAmount(totals.igst)}</strong>
              </div>
            ) : null}
          </>
        ) : null}
      </div>

      {/* Final Invoice Amount */}
      <div className="invoice-totals-final" aria-live="polite">
        <span>Total Invoice Amount</span>
        <strong>{formatAmount(totals.total)}</strong>

        {taxMode !== "none" ? (
          <small>
            {taxPricing === "inclusive"
              ? "Tax-inclusive pricing"
              : "Includes applicable tax"}
          </small>
        ) : (
          <small>Non-GST Invoice</small>
        )}
      </div>
    </section>
  );
}

export default InvoiceTotals;