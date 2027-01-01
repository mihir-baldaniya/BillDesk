// Currency Context
import { useCurrency } from "../../../app/providers/CurrencyProvider";
// Currency Utilities
import {
  toMajorAmount,
  formatCurrency,
  convertCurrency,
} from "../../../shared/utils/currency";
import { formatReportQuantity } from "../utils/reportCalculation";
// Pending Invoice Summary
const pendingFields = [
  { label: "Total Invoices", key: "invoiceCount", type: "number" },
  { label: "Total Amount", key: "totalAmount" },
  { label: "Paid Amount", key: "paidAmount" },
  { label: "Outstanding Amount", key: "outstandingAmount" },
];
// Report Summary Fields
const summaryFields = {
  sales: [
    { label: "Total Invoices", key: "invoiceCount", type: "number" },
    { label: "Subtotal", key: "subtotal" },
    { label: "Total Discount", key: "discountAmount" },
    { label: "Taxable Amount", key: "taxableAmount" },
    { label: "Total Tax", key: "totalTax" },
    { label: "Total Sales", key: "totalAmount" },
  ],
  payments: [
    { label: "Total Payments", key: "paymentCount", type: "number" },
    { label: "Received Amount", key: "totalAmount" },
  ],
  outstanding: pendingFields,
  overdue: pendingFields,
  clients: [
    { label: "Total Invoices", key: "invoiceCount", type: "number" },
    { label: "Total Sales", key: "totalAmount" },
    { label: "Received Amount", key: "paidAmount" },
    { label: "Outstanding Amount", key: "outstandingAmount" },
  ],
  products: [
    { label: "Subtotal", key: "subtotal" },
    { label: "Total Discount", key: "discountAmount" },
    { label: "Taxable Amount", key: "taxableAmount" },
    { label: "Total Tax", key: "totalTax" },
    { label: "Total Sales", key: "totalAmount" },
  ],
  tax: [
    { label: "Total Invoices", key: "invoiceCount", type: "number" },
    { label: "Taxable Amount", key: "taxableAmount" },
    { label: "Total CGST", key: "cgstAmount" },
    { label: "Total SGST", key: "sgstAmount" },
    { label: "Total IGST", key: "igstAmount" },
    { label: "Total Tax", key: "totalTax" },
    { label: "Total Amount", key: "totalAmount" },
  ],
  expenses: [
    { label: "Total Expenses", key: "totalExpenses" },
    { label: "Total Transactions", key: "totalTransactions", type: "number" },
  ],
};
// Calculate Combined Report Summary
function getCombinedSummary(summary, fields, targetCurrency, rates) {
  if (!targetCurrency || !summary.length || !fields.length) {
    return null;
  }
  const values = {};
  const convertedFields = new Set();
  for (const field of fields) {
    let total = 0;
    for (const item of summary) {
      const value = item[field.key];
      if (!Number.isSafeInteger(value)) {
        return null;
      }
      // Calculate Non-monetary Values
      if (field.type === "number") {
        total += value;
        continue;
      }
      // Convert Original Monetary Amount
      if (!item.currency) return null;
      if (value === 0) continue;
      const majorAmount = toMajorAmount(value, item.currency);
      const convertedAmount = convertCurrency(
        majorAmount,
        item.currency,
        targetCurrency,
        rates,
      );
      if (convertedAmount === null) return null;
      total += convertedAmount;
      if (item.currency !== targetCurrency) {
        convertedFields.add(field.key);
      }
    }
    if (!Number.isFinite(total)) return null;
    if (
      field.type === "number" &&
      !Number.isSafeInteger(total)
    ) {
      return null;
    }
    values[field.key] = total;
  }
  return {
    currency: targetCurrency,
    values,
    convertedFields,
    isConverted: convertedFields.size > 0,
  };
}
// Report Summary
function ReportSummary({ reportType, summary = [] }) {
  // Global Currency Information
  const {
    displayCurrency,
    locale,
    rates,
    formatOriginalAmount,
  } = useCurrency();
  const fields = summaryFields[reportType] ?? [];
  // Combined Currency Summary
  const combinedSummary = getCombinedSummary(
    summary,
    fields,
    displayCurrency,
    rates,
  );
  // Format Combined Summary Value
  function formatCombinedValue(field) {
    const value = combinedSummary.values[field.key];
    if (field.type === "number") {
      return formatReportQuantity(value);
    }
    const formatted = formatCurrency(
      value,
      combinedSummary.currency,
      locale || "en-IN",
    );
    return combinedSummary.convertedFields.has(field.key)
      ? `≈ ${formatted}`
      : formatted;
  }
  // Format Original Summary Value
  function formatOriginalValue(item, field) {
    const value = item[field.key];
    if (!Number.isSafeInteger(value)) return "—";
    if (field.type === "number") {
      return formatReportQuantity(value);
    }
    if (!item.currency) return "—";
    return formatOriginalAmount(value, item.currency);
  }
  // Empty Summary
  if (!summary.length || !fields.length) {
    return (
      <>
        <div className="report-summary-empty">
          No summary available for the selected filters.
        </div>
      </>
    );
  }
  // Preserve Original Tax Summary
  const showOriginalSummary =
    !combinedSummary ||
    (reportType === "tax" && combinedSummary.isConverted);
  // Frontend UI
  return (
    <>
      <section className="report-summary">
        {/* Combined Currency Summary */}
        {combinedSummary && (
          <div className="report-summary-group">
            <h3 className="report-summary-heading">
              Summary ({combinedSummary.currency})
              {combinedSummary.isConverted && " — Estimated conversion"}
            </h3>
            <div className="report-summary-grid">
              {fields.map((field) => (
                <div
                  className="report-summary-card"
                  key={field.key}
                >
                  <span>{field.label}</span>
                  <strong>
                    {formatCombinedValue(field)}
                  </strong>
                </div>
              ))}
            </div>
          </div>
        )}
        {/* Original Currency Summary */}
        {showOriginalSummary &&
          summary.map((item, index) => (
            <div
              className="report-summary-group"
              key={`${item.currency}-${index}`}
            >
              <h3 className="report-summary-heading">
                Original Summary ({item.currency || "—"})
              </h3>
              <div className="report-summary-grid">
                {fields.map((field) => (
                  <div
                    className="report-summary-card"
                    key={field.key}
                  >
                    <span>{field.label}</span>
                    <strong>
                      {formatOriginalValue(item, field)}
                    </strong>
                  </div>
                ))}
              </div>
            </div>
          ))}
      </section>
    </>
  );
}
export default ReportSummary;