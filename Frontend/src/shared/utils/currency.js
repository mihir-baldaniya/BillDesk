// Get Currency Decimal Places
export function getCurrencyDecimals(currency) {
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency,
  }).resolvedOptions().maximumFractionDigits;
}

// Convert Minor Units to Major Units
export function toMajorAmount(amount, currency) {
  if (!Number.isSafeInteger(amount)) {
    throw new Error("Invalid monetary amount");
  }

  const decimals = getCurrencyDecimals(currency);

  return amount / 10 ** decimals;
}

// Format Currency Amount
export function formatCurrency(
  amount,
  currency,
  locale = "en",
) {
  if (!Number.isFinite(amount)) {
    return "—";
  }

  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
  }).format(amount);
}

// Convert Amount to Display Currency
export function convertCurrency(
  amount,
  sourceCurrency,
  displayCurrency,
  rates = {},
) {
  if (!Number.isFinite(amount)) {
    return null;
  }

  if (sourceCurrency === displayCurrency) {
    return amount;
  }

  // Rates Are Based on Display Currency
  const rate = rates[sourceCurrency];

  if (!Number.isFinite(rate) || rate <= 0) {
    return null;
  }

  const convertedAmount = amount / rate;

  return Number.isFinite(convertedAmount)
    ? convertedAmount
    : null;
}