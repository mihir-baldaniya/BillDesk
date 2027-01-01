// Imports
const { currencies } = require("../constants/invoiceOptions");
// Supported Currencies
const currencyCodes = new Set(
  currencies.map((currency) => currency.code),
);
// Report Columns
const reportColumns = {
  sales: [
    "invoiceNumber",
    "invoiceDate",
    "clientName",
    "currency",
    "subtotal",
    "discountAmount",
    "taxableAmount",
    "totalTax",
    "totalAmount",
    "paidAmount",
    "paymentStatus",
  ],
  payment: [
    "invoiceNumber",
    "clientName",
    "paymentDate",
    "currency",
    "amount",
    "method",
    "reference",
  ],
  outstanding: [
    "invoiceNumber",
    "invoiceDate",
    "dueDate",
    "clientName",
    "currency",
    "totalAmount",
    "paidAmount",
    "outstandingAmount",
    "paymentStatus",
  ],
  overdue: [
    "invoiceNumber",
    "invoiceDate",
    "dueDate",
    "clientName",
    "currency",
    "totalAmount",
    "paidAmount",
    "outstandingAmount",
    "overdueDays",
  ],
  client: [
    "clientName",
    "currency",
    "invoiceCount",
    "totalAmount",
    "paidAmount",
    "outstandingAmount",
  ],
  product: [
    "itemName",
    "unit",
    "quantity",
    "currency",
    "subtotal",
    "discountAmount",
    "taxableAmount",
    "taxAmount",
    "totalAmount",
  ],
  tax: [
    "invoiceNumber",
    "invoiceDate",
    "clientName",
    "currency",
    "taxMode",
    "taxableAmount",
    "cgstAmount",
    "sgstAmount",
    "igstAmount",
    "totalTax",
    "totalAmount",
  ],
  expense: [
    "title",
    "category",
    "expenseDate",
    "currency",
    "amount",
    "paymentMethod",
    "note",
  ],
};
// Monetary Fields
const amountFields = new Set([
  "amount",
  "subtotal",
  "discountAmount",
  "taxableAmount",
  "taxAmount",
  "cgstAmount",
  "sgstAmount",
  "igstAmount",
  "totalTax",
  "totalAmount",
  "paidAmount",
  "outstandingAmount",
]);
// Date Fields
const dateFields = new Set([
  "invoiceDate",
  "dueDate",
  "paymentDate",
  "expenseDate",
]);
// Format Original Currency Amount
function formatAmount(amount, currency) {
  if (!Number.isSafeInteger(amount)) {
    throw new Error("Invalid report amount");
  }
  if (!currencyCodes.has(currency)) {
    throw new Error("Invalid report currency");
  }
  const decimals = new Intl.NumberFormat("en", {
    style: "currency",
    currency,
  }).resolvedOptions().maximumFractionDigits;
  const sign = amount < 0 ? "-" : "";
  const value = String(Math.abs(amount));
  if (decimals === 0) {
    return `${sign}${value}`;
  }
  const paddedValue = value.padStart(decimals + 1, "0");
  const whole = paddedValue.slice(0, -decimals);
  const fraction = paddedValue.slice(-decimals);
  return `${sign}${whole}.${fraction}`;
}
// Prepare Report Rows
function getReportRows(reportType, data) {
  switch (reportType) {
    case "payment":
      return data.payments ?? [];
    case "client":
      return data.clients ?? [];
    case "product":
      return data.items ?? [];
    case "expense":
      return data.expenses ?? [];
    case "sales":
      return (data.invoices ?? []).map((invoice) => ({
        ...invoice,
        ...invoice.totals,
        clientName: invoice.clientInfo?.name ?? "",
      }));
    default:
      return data.invoices ?? [];
  }
}
// Format Report Values
function formatValue(row, field) {
  const value = row[field];
  if (value == null) return "";
  if (amountFields.has(field)) {
    return formatAmount(value, row.currency);
  }
  if (dateFields.has(field)) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      throw new Error("Invalid report date");
    }
    return date.toISOString().slice(0, 10);
  }
  return value;
}
// Protect Against CSV Formula Injection
function escapeCsv(value, isAmount = false) {
  let text = String(value ?? "");
  const trustedNumber =
    (typeof value === "number" && Number.isFinite(value)) ||
    (isAmount && /^-?\d+(\.\d+)?$/.test(text));
  if (
    !trustedNumber &&
    /^\s*[=+\-@\t\r\n＝＋－＠]/.test(text)
  ) {
    text = "'" + text;
  }
  return `"${text.replace(/"/g, '""')}"`;
}
// Generate Report CSV
function generateReportCsv(reportType, data) {
  if (!Object.hasOwn(reportColumns, reportType)) {
    throw new Error("Invalid report type");
  }
  const columns = reportColumns[reportType];
  const rows = getReportRows(reportType, data);
  // Generate Header
  const header = columns
    .map((field) => {
      const label = field.replace(/([a-z])([A-Z])/g, "$1 $2");
      return escapeCsv(
        label[0].toUpperCase() + label.slice(1),
      );
    })
    .join(",");
  // Generate Report Records
  const lines = rows.map((row) =>
    columns
      .map((field) =>
        escapeCsv(
          formatValue(row, field),
          amountFields.has(field),
        ),
      )
      .join(","),
  );
  return "\uFEFF" + [header, ...lines].join("\r\n");
}
// Return JSON or CSV Report
function sendReport(resp, context, reportName, data) {
  if (!context.exportCsv) {
    return resp.status(200).json({
      status: true,
      message: `${reportName} report fetched successfully`,
      data,
    });
  }
  // Validate Export Limit
  const reportType = reportName.toLowerCase();
  if (!Object.hasOwn(reportColumns, reportType)) {
    throw new Error("Invalid report type");
  }
  const rows = getReportRows(reportType, data);
  if (
    data.pagination.total > context.limit ||
    rows.length > context.limit
  ) {
    return resp.status(400).json({
      status: false,
      message: "Too many rows to export. Please select a shorter date range",
    });
  }
  // Download CSV Report
  const csv = generateReportCsv(reportType, data);
  resp.attachment(`${reportType}-report.csv`);
  resp.set("Content-Type", "text/csv; charset=utf-8");
  return resp.status(200).send(csv);
}
// Export Report Service
module.exports = {
  sendReport,
};