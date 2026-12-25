// Convert Minor Currency Units into Normal Amount
export function getExpenseAmount(amount, currency) {
  const decimalPlaces = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
  }).resolvedOptions().maximumFractionDigits;

  return amount / Math.pow(10, decimalPlaces);
}

// Format Expense Amount with Currency Symbol
export function formatExpenseAmount(amount, currency) {
  const value = getExpenseAmount(amount, currency);

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
  }).format(value);
}

// Format Expense Date
export function formatExpenseDate(date) {
  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}