// Imports
const { countries: countryData } = require("countries-list");

const {
  getCountryCallingCode,
  isSupportedCountry,
} = require("libphonenumber-js");

const {
  currencies,
  languages,
  appLanguages,
  DEFAULT_LANGUAGE,
  DEFAULT_APP_LANGUAGE,
} = require("./invoiceOptions");

// Default Country
const DEFAULT_COUNTRY = "IN";

// Supported Countries
const supportedCountryCodes = new Set([
  "IN",
  "US",
  "GB",
  "AE",
  "AU",
  "CA",
  "JP",
  "CN",
  "KR",
  "BR",
  "MX",
  "RU",
  "FR",
  "DE",
  "IT",
  "ES",
  "PT",
]);

// Supported Currencies
const supportedCurrencyCodes = new Set(
  currencies.map((currency) => currency.code),
);

// Prepare Country Configuration
const countries = Object.entries(countryData)
  .filter(([code, country]) => {
    return (
      supportedCountryCodes.has(code) &&
      isSupportedCountry(code) &&
      country.currency.some((currency) =>
        supportedCurrencyCodes.has(currency),
      )
    );
  })
  .map(([code, country]) => {
    // Find Supported Currencies
    const availableCurrencies = currencies.filter((currency) =>
      country.currency.includes(currency.code),
    );

    const currency =
      country.currency
        .map((currencyCode) =>
          availableCurrencies.find(
            (item) => item.code === currencyCode,
          ),
        )
        .find(Boolean) || null;

    // Find Recommended Application Language
    const appLanguage =
      country.languages.find((code) =>
        appLanguages.some((language) => language.code === code),
      ) || DEFAULT_APP_LANGUAGE;

    // Find Recommended Invoice Language
    const invoiceLanguage =
      country.languages.find((code) =>
        languages.some((language) => language.code === code),
      ) || DEFAULT_LANGUAGE;

    // Get Country Calling Code
    const phoneCode = `+${getCountryCallingCode(code)}`;

    return {
      code,
      name: country.name,
      nativeName: country.native,
      continent: country.continent,
      phoneCode,

      countryCurrencies: country.currency,

      availableCurrencies: availableCurrencies.map(
        (item) => item.code,
      ),

      defaultCurrency: currency?.code ?? null,
      currencyName: currency?.name ?? "",
      currencySymbol: currency?.symbol ?? "",

      availableLanguages: country.languages,
      appLanguage,
      invoiceLanguage,
      locale: `${appLanguage}-${code}`,

      paperSize: "A4",
    };
  })
  .sort((a, b) => a.name.localeCompare(b.name, "en"));

// Get Country Configuration
function getCountry(code) {
  if (typeof code !== "string") {
    return null;
  }

  const countryCode = code.trim().toUpperCase();

  return (
    countries.find(
      (country) => country.code === countryCode,
    ) || null
  );
}

// Validate Country Code
function isValidCountry(code) {
  return getCountry(code) !== null;
}

// Search Countries
function searchCountries(search = "") {
  if (typeof search !== "string") {
    return [];
  }

  const query = search.trim().toLowerCase();

  if (!query) {
    return countries;
  }

  return countries.filter((country) =>
    [
      country.code,
      country.name,
      country.nativeName,
      country.phoneCode,
      ...country.countryCurrencies,
    ].some((value) =>
      value.toLowerCase().includes(query),
    ),
  );
}

// Export Country Configuration
module.exports = {
  DEFAULT_COUNTRY,
  countries,
  getCountry,
  isValidCountry,
  searchCountries,
};