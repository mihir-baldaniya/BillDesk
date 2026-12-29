// Convert Smallest Currency Unit
export function convertAmount(amount, currency = "INR") {
  const formatter = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
  });

  const digits = formatter.resolvedOptions().maximumFractionDigits;

  return (amount ?? 0) / 10 ** digits;
}

// Format Currency Amount
export function formatDashboardCurrency(amount, currency = "INR") {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
  }).format(convertAmount(amount, currency));
}