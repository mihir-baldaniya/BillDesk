// Currency Context
import { useCurrency } from "../../../app/providers/CurrencyProvider";
// Utilities
import {
  formatReportDate,
  formatReportQuantity,
  formatReportLabel,
} from "../utils/reportCalculation";
// Outstanding Invoice Columns
const pendingColumns = [
  { label: "Invoice Number", key: "invoiceNumber" },
  { label: "Client", key: "clientName" },
  { label: "Invoice Date", key: "invoiceDate", type: "date" },
  { label: "Due Date", key: "dueDate", type: "date" },
  { label: "Total Amount", key: "totalAmount", type: "amount" },
  { label: "Paid Amount", key: "paidAmount", type: "amount" },
  { label: "Outstanding", key: "outstandingAmount", type: "amount" },
];
// Report Table Columns
const reportColumns = {
  sales: [
    { label: "Invoice Number", key: "invoiceNumber" },
    { label: "Client", key: "clientName" },
    { label: "Invoice Date", key: "invoiceDate", type: "date" },
    { label: "Subtotal", key: "subtotal", type: "amount" },
    { label: "Discount", key: "discountAmount", type: "amount" },
    { label: "Tax", key: "totalTax", type: "amount" },
    { label: "Total Amount", key: "totalAmount", type: "amount" },
    { label: "Payment Status", key: "paymentStatus", type: "label" },
  ],
  payments: [
    { label: "Invoice Number", key: "invoiceNumber" },
    { label: "Client", key: "clientName" },
    { label: "Payment Date", key: "paymentDate", type: "date" },
    { label: "Payment Method", key: "method", type: "label" },
    { label: "Reference", key: "reference" },
    { label: "Amount", key: "amount", type: "amount" },
  ],
  outstanding: [
    ...pendingColumns,
    { label: "Payment Status", key: "paymentStatus", type: "label" },
  ],
  overdue: [
    ...pendingColumns,
    { label: "Overdue Days", key: "overdueDays", type: "number" },
  ],
  clients: [
    { label: "Client", key: "clientName" },
    { label: "Total Invoices", key: "invoiceCount", type: "number" },
    { label: "Total Sales", key: "totalAmount", type: "amount" },
    { label: "Paid Amount", key: "paidAmount", type: "amount" },
    { label: "Outstanding", key: "outstandingAmount", type: "amount" },
  ],
  products: [
    { label: "Product / Service", key: "itemName" },
    { label: "Quantity", key: "quantity", type: "number" },
    { label: "Unit", key: "unit" },
    { label: "Subtotal", key: "subtotal", type: "amount" },
    { label: "Discount", key: "discountAmount", type: "amount" },
    { label: "Taxable Amount", key: "taxableAmount", type: "amount" },
    { label: "Tax", key: "taxAmount", type: "amount" },
    { label: "Total Amount", key: "totalAmount", type: "amount" },
  ],
  tax: [
    { label: "Invoice Number", key: "invoiceNumber" },
    { label: "Client", key: "clientName" },
    { label: "Invoice Date", key: "invoiceDate", type: "date" },
    { label: "Tax Mode", key: "taxMode", type: "label" },
    { label: "Taxable Amount", key: "taxableAmount", type: "amount" },
    { label: "CGST", key: "cgstAmount", type: "amount" },
    { label: "SGST", key: "sgstAmount", type: "amount" },
    { label: "IGST", key: "igstAmount", type: "amount" },
    { label: "Total Tax", key: "totalTax", type: "amount" },
    { label: "Total Amount", key: "totalAmount", type: "amount" },
  ],
  expenses: [
    { label: "Expense Title", key: "title" },
    { label: "Category", key: "category" },
    { label: "Expense Date", key: "expenseDate", type: "date" },
    { label: "Payment Method", key: "paymentMethod" },
    { label: "Original Currency", key: "currency" },
    { label: "Amount", key: "amount", type: "amount" },
    { label: "Note", key: "note" },
  ],
  expenseCategories: [
    { label: "Category", key: "category" },
    { label: "Original Currency", key: "currency" },
    { label: "Transactions", key: "totalTransactions", type: "number" },
    { label: "Total Expenses", key: "totalExpenses", type: "amount" },
  ],
};
// Prepare Report Rows
function getReportRows(reportType, data) {
  switch (reportType) {
    case "payments":
      return data.payments ?? [];
    case "clients":
      return data.clients ?? [];
    case "products":
      return data.items ?? [];
    case "expenses":
      return data.expenses ?? [];
    case "expenseCategories":
      return data.categories ?? [];
    case "sales":
      return (data.invoices ?? []).map((invoice) => ({
        ...invoice,
        ...invoice.totals,
        clientName: invoice.clientInfo?.name,
      }));
    default:
      return data.invoices ?? [];
  }
}
// Report Amount
function ReportAmount({ amount, currency }) {
  // Global Currency Information
  const {
    displayCurrency,
    rates,
    formatAmount,
    formatOriginalAmount,
  } = useCurrency();
  const validAmount =
    Number.isSafeInteger(amount) && Boolean(currency);
  const rate = rates[currency];
  // Check Available Currency Conversion
  const showOriginal =
    validAmount &&
    displayCurrency &&
    displayCurrency !== currency &&
    Number.isFinite(rate) &&
    rate > 0;
  // Format Monetary Values
  const displayAmount = validAmount
    ? formatAmount(amount, currency)
    : "—";
  const originalAmount = showOriginal
    ? formatOriginalAmount(amount, currency)
    : "";
  // Frontend UI
  return (
    <>
      <span className="report-display-amount">
        {displayAmount}
      </span>
      {showOriginal && (
        <small className="report-original-amount">
          {originalAmount} ({currency})
        </small>
      )}
    </>
  );
}
// Format Report Table Values
function formatValue(row, column) {
  const value = row[column.key];
  switch (column.type) {
    case "amount":
      return (
        <ReportAmount
          amount={value}
          currency={row.currency}
        />
      );
    case "date":
      return formatReportDate(value);
    case "number":
      return formatReportQuantity(value);
    case "label":
      return formatReportLabel(value);
    default:
      return value == null || value === "" ? "—" : value;
  }
}
// Report Table
function ReportTable({ reportType, data = {} }) {
  // Prepare Report Information
  const columns = reportColumns[reportType] ?? [];
  const rows = getReportRows(reportType, data);
  const hasRecords = rows.length > 0 && columns.length > 0;
  // Frontend UI
  return (
    <>
      {!hasRecords ? (
        <div className="report-table-empty">
          <h3>No records found</h3>
          <p>Try changing the selected date range.</p>
        </div>
      ) : (
        <div className="report-table-wrapper">
          <table className="report-table">
            {/* Table Header */}
            <thead>
              <tr>
                {columns.map((column) => (
                  <th key={column.key} scope="col">
                    {column.label}
                  </th>
                ))}
              </tr>
            </thead>
            {/* Table Records */}
            <tbody>
              {rows.map((row, index) => (
                <tr key={row.paymentId ?? row._id ?? index}>
                  {columns.map((column) => (
                    <td
                      key={column.key}
                      className={
                        column.type === "amount"
                          ? "report-table-amount"
                          : ""
                      }
                    >
                      {formatValue(row, column)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
export default ReportTable;