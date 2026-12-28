// Escape User Information Before Adding to HTML
function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

// Format Stored Invoice Amount
function formatAmount(amount, currency = "INR", language = "en-IN") {
  const formatter = new Intl.NumberFormat(language, {
    style: "currency",
    currency,
  });

  const decimals = formatter.resolvedOptions().maximumFractionDigits;

  return formatter.format(amount / 10 ** decimals);
}

// Format Invoice Date
function formatDate(date, language = "en-IN") {
  if (!date) return "—";

  return new Date(date).toLocaleDateString(language, {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

// Export PDF Helper Functions
module.exports = {
  escapeHtml,
  formatAmount,
  formatDate,
};