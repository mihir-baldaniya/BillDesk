// Imports
const { DEFAULT_CURRENCY } = require("../constants/invoiceOptions");

const {
  isValidCurrency,
  getExchangeRates,
} = require("../services/currencyService");

// GET - Exchange Rates
async function handleExchangeRatesGet(req, resp) {
  resp.set("Cache-Control", "no-store");

  try {
    const base = req.query.base ?? DEFAULT_CURRENCY;

    // Validate Base Currency
    if (typeof base !== "string") {
      return resp.status(400).json({
        status: false,
        message: "Invalid base currency",
      });
    }

    const baseCurrency = base.trim().toUpperCase();

    if (!isValidCurrency(baseCurrency)) {
      return resp.status(400).json({
        status: false,
        message: "Unsupported base currency",
      });
    }

    // Get Exchange Rates
    const result = await getExchangeRates(baseCurrency);

    return resp.status(200).json({
      status: true,
      message: "Exchange rates fetched successfully",
      data: result,
    });
  } catch (error) {
    console.error("Currency API Error:", error.name);

    return resp.status(502).json({
      status: false,
      message: "Exchange rates are temporarily unavailable",
    });
  }
}

// Export Currency Controller
module.exports = {
  handleExchangeRatesGet,
};