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
};

const amountFields = [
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
];

const dateFields = ["invoiceDate", "dueDate", "paymentDate"];

// Get Report Rows
function getReportRows(reportType, data) {
  if (reportType === "payment") return data.payments;
  if (reportType === "client") return data.clients;
  if (reportType === "product") return data.items;

  if (reportType === "sales") {
    return data.invoices.map((invoice) => ({
      ...invoice,
      ...invoice.totals,
      clientName: invoice.clientInfo?.name ?? "",
    }));
  }

  return data.invoices;
}

// Format Currency Amount
function formatAmount(amount, currency) {
  const options = new Intl.NumberFormat("en", {
    style: "currency",
    currency,
  }).resolvedOptions();

  const digits = options.maximumFractionDigits;

  return (amount / 10 ** digits).toFixed(digits);
}

// Format Report Values
function formatValue(row, field) {
  const value = row[field];

  if (value == null) return "";

  if (amountFields.includes(field)) {
    return formatAmount(value, row.currency);
  }

  if (dateFields.includes(field)) {
    return new Date(value).toISOString().slice(0, 10);
  }

  return value;
}

// Prevent CSV Formula Injection
function escapeCsv(value) {
  let text = String(value ?? "");

  if (/^[\t\r\n]|^\s*[=+\-@＝＋－＠]/.test(text)) {
    text = "'" + text;
  }

  return '"' + text.replace(/"/g, '""') + '"';
}

// Generate CSV
function generateReportCsv(reportType, data) {
  const columns = reportColumns[reportType];
  const rows = getReportRows(reportType, data);

  const header = columns
    .map((field) => {
      const label = field.replace(/([a-z])([A-Z])/g, "$1 $2");

      return escapeCsv(
        label[0].toUpperCase() + label.slice(1),
      );
    })
    .join(",");

  const lines = rows.map((row) => {
    return columns
      .map((field) => escapeCsv(formatValue(row, field)))
      .join(",");
  });

  return "\uFEFF" + [header, ...lines].join("\r\n");
}

// Return JSON or CSV
function sendReport(resp, context, reportName, data) {
  if (context.exportCsv === false) {
    return resp.status(200).json({
      status: true,
      message: `${reportName} report fetched successfully`,
      data,
    });
  }

  if (data.pagination.total > context.limit) {
    return resp.status(400).json({
      status: false,
      message: "Too many rows to export. Please select a shorter date range",
    });
  }

  const reportType = reportName.toLowerCase();
  const csv = generateReportCsv(reportType, data);

  resp.attachment(`${reportType}-report.csv`);
  resp.set("Content-Type", "text/csv; charset=utf-8");

  return resp.status(200).send(csv);
}

module.exports = { sendReport };