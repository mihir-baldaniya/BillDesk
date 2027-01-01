// Imports
const { currencies } = require("../constants/invoiceOptions");

// Exchange Rate Configuration
const API_URL = "https://api.frankfurter.dev/v2/rates";
const CACHE_DURATION = 60 * 60 * 1000;

// Supported Currencies
const supportedCurrencies = new Set(
  currencies.map((currency) => currency.code),
);

// Exchange Rate Cache
const exchangeRateCache = new Map();

// Validate Currency
function isValidCurrency(currency) {
  return (
    typeof currency === "string" &&
    supportedCurrencies.has(currency)
  );
}

// Fetch Exchange Rates
async function getExchangeRates(baseCurrency) {
  if (!isValidCurrency(baseCurrency)) {
    throw new Error("Invalid currency");
  }

  // Return Cached Exchange Rates
  const cached = exchangeRateCache.get(baseCurrency);

  if (
    cached &&
    Date.now() - cached.cachedAt < CACHE_DURATION
  ) {
    return cached.data;
  }

  // Fetch Latest Exchange Rates
  const response = await fetch(
    `${API_URL}?base=${encodeURIComponent(baseCurrency)}`,
    {
      signal: AbortSignal.timeout(10000),
    },
  );

  if (!response.ok) {
    throw new Error("Unable to fetch exchange rates");
  }

  const result = await response.json();

  if (!Array.isArray(result)) {
    throw new Error("Invalid exchange rate response");
  }

  // Prepare Exchange Rates
  const rates = {
    [baseCurrency]: 1,
  };

  const rateDates = {};

  for (const item of result) {
    if (
      item.base !== baseCurrency ||
      !isValidCurrency(item.quote) ||
      typeof item.rate !== "number" ||
      !Number.isFinite(item.rate) ||
      item.rate <= 0 ||
      typeof item.date !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(item.date)
    ) {
      continue;
    }

    rates[item.quote] = item.rate;
    rateDates[item.quote] = item.date;
  }

  if (Object.keys(rates).length <= 1) {
    throw new Error("Exchange rates are unavailable");
  }

  // Prepare Exchange Rate Response
  const data = {
    baseCurrency,
    rates,
    rateDates,
    source: "Frankfurter",
    fetchedAt: new Date().toISOString(),
  };

  // Save Exchange Rates in Cache
  exchangeRateCache.set(baseCurrency, {
    data,
    cachedAt: Date.now(),
  });

  return data;
}

// Export Currency Services
module.exports = {
  isValidCurrency,
  getExchangeRates,
};