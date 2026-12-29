import { formatReportAmount, formatReportQuantity, } from "../utils/reportCalculation";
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
    { label: "Total Transactions", key: "totalTransactions", type: "number", },
  ],
};

function ReportSummary({ reportType, summary = [] }) {
  const fields = summaryFields[reportType] ?? [];

  // Format Summary Value
  function formatValue(item, field) {
    const value = item[field.key];

    if (field.type === "number") {
      return formatReportQuantity(value);
    }

    return formatReportAmount(value, item.currency);
  }

  if (summary.length === 0) {
    return (
      <div className="report-summary-empty">
        No summary available for the selected filters.
      </div>
    );
  }

  return (
    <section className="report-summary">
      {summary.map((item) => (
        <div
          className="report-summary-group"
          key={item.currency}
        >
          {/* Report Currency */}
          <h3 className="report-summary-heading">
            Summary ({item.currency})
          </h3>

          {/* Summary Cards */}
          <div className="report-summary-grid">
            {fields.map((field) => (
              <div
                className="report-summary-card"
                key={field.key}
              >
                <span>{field.label}</span>

                <strong>
                  {formatValue(item, field)}
                </strong>
              </div>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}

export default ReportSummary;