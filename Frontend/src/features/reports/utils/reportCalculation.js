// Format Currency Amount
export function formatReportAmount(amount, currency = "INR") {
  if (Number.isFinite(amount) === false) return "—";

  const formatter = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
  });

  const digits = formatter.resolvedOptions().maximumFractionDigits;

  return formatter.format(amount / 10 ** digits);
}

// Format Date
export function formatReportDate(date) {
  if (!date) return "—";

  const value = new Date(date);

  if (Number.isNaN(value.getTime())) return "—";

  return value.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

// Format Quantity
export function formatReportQuantity(quantity) {
  if (Number.isFinite(quantity) === false) return "—";

  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 6,
  }).format(quantity);
}

// Report Labels
const reportLabels = {
  draft: "Draft",
  issued: "Issued",
  sent: "Sent",
  cancelled: "Cancelled",

  unpaid: "Unpaid",
  partially_paid: "Partially Paid",
  paid: "Paid",

  cash: "Cash",
  upi: "UPI",
  "bank-transfer": "Bank Transfer",
  card: "Card",
  cheque: "Cheque",
  other: "Other",

  none: "Non-GST",
  "cgst-sgst": "CGST + SGST",
  igst: "IGST",

  inclusive: "Tax Inclusive",
  exclusive: "Tax Exclusive",
};

// Format Labels
export function formatReportLabel(value) {
  if (!value) return "—";

  return reportLabels[value] ?? value;
}