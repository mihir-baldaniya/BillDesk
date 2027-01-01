// Imports
import { createContext, useContext, useEffect, useState } from "react";

import axios from "axios";

// Currency Utilities
import {
  toMajorAmount,
  formatCurrency,
  convertCurrency,
} from "../../shared/utils/currency";

// Currency Context
const CurrencyContext = createContext(null);

const API_URL = import.meta.env.VITE_API_URL;
const REFRESH_INTERVAL = 60 * 60 * 1000;

// Global Currency Provider
function CurrencyProvider({
  children,
  token,
  defaultCurrency = "",
  displayCurrency = "",
  locale = "en",
}) {
  // Currency Configuration
  const activeCurrency = displayCurrency || defaultCurrency;

  // Exchange Rate States
  const [rateData, setRateData] = useState(null);
  const [loadingRates, setLoadingRates] = useState(false);
  const [currencyError, setCurrencyError] = useState("");

  // Load Exchange Rates
  useEffect(() => {
    if (!token || !activeCurrency) {
      setRateData(null);
      setLoadingRates(false);
      setCurrencyError("");
      return;
    }

    const controller = new AbortController();

    async function loadExchangeRates() {
      setLoadingRates(true);
      setCurrencyError("");

      try {
        const response = await axios.get(`${API_URL}/currency/rates`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          params: {
            base: activeCurrency,
          },
          signal: controller.signal,
          timeout: 15000,
        });

        if (controller.signal.aborted) return;

        if (
          !response.data.status ||
          response.data.data?.baseCurrency !== activeCurrency
        ) {
          throw new Error("Invalid exchange rate response");
        }

        setRateData(response.data.data);
      } catch (error) {
        if (controller.signal.aborted) return;

        setRateData(null);

        setCurrencyError(
          error.response?.data?.message || "Unable to load exchange rates"
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoadingRates(false);
        }
      }
    }

    loadExchangeRates();

    // Refresh Exchange Rates
    const interval = setInterval(loadExchangeRates, REFRESH_INTERVAL);

    return () => {
      controller.abort();
      clearInterval(interval);
    };
  }, [token, activeCurrency]);

  // Use Rates for the Selected Currency Only
  const currentRates =
    rateData?.baseCurrency === activeCurrency ? rateData : null;

  const rates = currentRates?.rates || {};

  // Format Original Amount
  function formatOriginalAmount(amount, sourceCurrency) {
    const majorAmount = toMajorAmount(amount, sourceCurrency);

    return formatCurrency(majorAmount, sourceCurrency, locale || "en");
  }

  // Convert and Format Display Amount
  function formatAmount(amount, sourceCurrency) {
    const majorAmount = toMajorAmount(amount, sourceCurrency);

    const targetCurrency = activeCurrency || sourceCurrency;

    const convertedAmount = convertCurrency(
      majorAmount,
      sourceCurrency,
      targetCurrency,
      rates
    );

    // Preserve Original Amount if Rate Is Unavailable
    if (convertedAmount === null) {
      return `${formatOriginalAmount(
        amount,
        sourceCurrency
      )} (${sourceCurrency})`;
    }

    const formattedAmount = formatCurrency(
      convertedAmount,
      targetCurrency,
      locale || "en"
    );

    return sourceCurrency === targetCurrency
      ? formattedAmount
      : `≈ ${formattedAmount}`;
  }

  // Shared Currency Data
  const value = {
    defaultCurrency,
    displayCurrency: activeCurrency,
    locale,

    rates,
    rateDates: currentRates?.rateDates || {},
    loadingRates,
    currencyError,

    formatAmount,
    formatOriginalAmount,
  };

  // Frontend UI
  return (
    <>
      <CurrencyContext.Provider value={value}>
        {children}
      </CurrencyContext.Provider>
    </>
  );
}

// Access Global Currency
export function useCurrency() {
  const context = useContext(CurrencyContext);

  if (!context) {
    throw new Error("useCurrency must be used inside CurrencyProvider");
  }

  return context;
}

export default CurrencyProvider;
