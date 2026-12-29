import {
  formatReportAmount,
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
    { label: "Currency", key: "currency" },
    { label: "Amount", key: "amount", type: "amount" },
    { label: "Note", key: "note" },
  ],

  expenseCategories: [
    { label: "Category", key: "category" },
    { label: "Currency", key: "currency" },
    { label: "Transactions", key: "totalTransactions", type: "number" },
    { label: "Total Expenses", key: "totalExpenses", type: "amount" },
  ],
};

// Get Report Rows
function getReportRows(reportType, data) {
  if (reportType === "payments") return data.payments ?? [];
  if (reportType === "clients") return data.clients ?? [];
  if (reportType === "products") return data.items ?? [];
  if (reportType === "expenses") return data.expenses ?? [];
  if (reportType === "expenseCategories") return data.categories ?? [];

  if (reportType === "sales") {
    return (data.invoices ?? []).map((invoice) => ({
      ...invoice,
      ...invoice.totals,
      clientName: invoice.clientInfo?.name,
    }));
  }

  return data.invoices ?? [];
}

// Format Table Values
function formatValue(row, column) {
  const value = row[column.key];

  switch (column.type) {
    case "amount":
      return formatReportAmount(value, row.currency);

    case "date":
      return formatReportDate(value);

    case "number":
      return formatReportQuantity(value);

    case "label":
      return formatReportLabel(value);

    default:
      return value || "—";
  }
}

function ReportTable({ reportType, data = {} }) {
  const columns = reportColumns[reportType] ?? [];
  const rows = getReportRows(reportType, data);

  if (rows.length === 0) {
    return (
      <div className="report-table-empty">
        <h3>No records found</h3>
        <p>Try changing the selected date range.</p>
      </div>
    );
  }

  return (
    <div className="report-table-wrapper">
      <table className="report-table">
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key} scope="col">
                {column.label}
              </th>
            ))}
          </tr>
        </thead>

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
  );
}

export default ReportTable;