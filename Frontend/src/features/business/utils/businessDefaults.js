// Prepare Initial Business Configuration
export function createBusinessConfiguration(
  options = {},
  saved = {},
) {
  return {
    countryCode: saved.countryCode || "",
    businessType: saved.businessType || "",

    defaultCurrency: saved.countryCode
      ? saved.defaultCurrency || ""
      : "",

    appLanguage:
      saved.appLanguage ||
      options.defaultAppLanguage ||
      "en",

    invoiceLanguage:
      saved.invoiceLanguage ||
      options.defaultLanguage ||
      "en",

    locale: saved.locale || "",
    dateFormat: saved.dateFormat || "locale",
    invoicePaperSize: saved.invoicePaperSize || "A4",
  };
}

// Apply Country-Specific Defaults
export function applyCountryDefaults(
  configuration,
  country,
  options,
) {
  if (!country) {
    return configuration;
  }

  const firstSelection = !configuration.countryCode;

  const countryChanged =
    configuration.countryCode !== country.code;

  if (!countryChanged) {
    return configuration;
  }

  // Default Currency
  const validCurrency = options.currencies.some(
    (currency) => currency.code === country.defaultCurrency,
  );

  const defaultCurrency = validCurrency
    ? country.defaultCurrency
    : "";

  // Application Language
  const appLanguage = firstSelection
    ? country.appLanguage ||
      options.defaultAppLanguage ||
      "en"
    : configuration.appLanguage;

  // Invoice Language
  const invoiceLanguage = firstSelection
    ? country.invoiceLanguage ||
      options.defaultLanguage ||
      "en"
    : configuration.invoiceLanguage;

  return {
    ...configuration,

    countryCode: country.code,
    defaultCurrency,
    appLanguage,
    invoiceLanguage,

    locale: `${appLanguage}-${country.code}`,

    invoicePaperSize: firstSelection
      ? country.paperSize || "A4"
      : configuration.invoicePaperSize,
  };
}

// Update Configuration Field
export function updateBusinessConfiguration(
  configuration,
  name,
  value,
) {
  const result = {
    ...configuration,
    [name]: value,
  };

  if (name === "appLanguage" && result.countryCode) {
    result.locale = `${value}-${result.countryCode}`;
  }

  return result;
}

// Prepare Initial Business Information
export function createBusinessInformation(
  options = {},
  saved = {},
) {
  const documentLabels = options.setupDocumentLabels || [];

  const documentLabel = documentLabels.includes(
    saved.documentLabel,
  )
    ? saved.documentLabel
    : options.defaultDocumentLabel || "Invoice";

  return {
    businessName: saved.businessName || "",
    ownerName: saved.ownerName || "",

    phoneCountryCode:
      saved.phoneCountryCode ||
      saved.countryCode ||
      "",

    phone: saved.phone || "",
    email: saved.email || "",
    website: saved.website || "",

    documentLabel,
  };
}

// Prepare Initial Address and Tax Information
export function createAddressTax(
  options = {},
  saved = {},
) {
  return {
    // Business Address
    address: saved.address || "",
    addressLine2: saved.addressLine2 || "",
    city: saved.city || "",
    state: saved.state || "",
    postalCode: saved.postalCode || "",

    // Tax Identification
    taxIdType: saved.taxIdType || "",
    taxType: saved.taxType || "",
    taxLabel: saved.taxLabel || "",
    taxNumber: saved.taxNumber || "",

    // Tax Preferences
    taxRegistrationStatus:
      saved.taxRegistrationStatus ||
      options.defaultTaxRegistrationStatus ||
      "unknown",

    defaultTaxMode:
      saved.defaultTaxMode ||
      options.defaultTaxMode ||
      "none",

    defaultTaxPricing:
      saved.defaultTaxPricing ||
      options.defaultTaxPricing ||
      "exclusive",
  };
}

// Prepare Initial Banking Information
export function createBankingInformation(
  options = {},
  saved = {},
) {
  const visibility =
    saved.paymentVisibility ||
    options.paymentVisibility ||
    {};

  return {
    // Bank Country
    bankCountryCode:
      saved.bankCountryCode ||
      saved.countryCode ||
      options.countryCode ||
      "",

    // Bank Account Information
    accountHolderName: saved.accountHolderName || "",
    bankName: saved.bankName || "",
    branchName: saved.branchName || "",
    accountType: saved.accountType || "",

    // Never Restore Masked Account Values
    accountNumber: "",
    confirmAccountNumber: "",

    iban: "",
    confirmIban: "",

    // International Banking Identifiers
    ifscCode: saved.ifscCode || "",
    swiftCode: saved.swiftCode || "",
    routingNumber: saved.routingNumber || "",
    sortCode: saved.sortCode || "",
    bsbCode: saved.bsbCode || "",
    institutionNumber: saved.institutionNumber || "",
    transitNumber: saved.transitNumber || "",

    // Additional Payment Information
    upiId: saved.upiId || "",
    paymentInstructions: saved.paymentInstructions || "",

    // Invoice Payment Visibility
    paymentVisibility: {
      showBankDetails:
        visibility.showBankDetails === true,

      showUpiId:
        visibility.showUpiId === true,

      showPaymentInstructions:
        visibility.showPaymentInstructions === true,
    },

    // Business Signature Visibility
    showSignatureOnInvoice:
      saved.showSignatureOnInvoice ??
      Boolean(saved.signature),
  };
}

// Prepare Saved Bank Account Status
export function createSavedBankInfo(saved = {}) {
  return {
    bankCountryCode:
      saved.bankCountryCode ||
      saved.countryCode ||
      "",

    hasAccountNumber:
      saved.hasAccountNumber === true,

    hasIban:
      saved.hasIban === true,

    bankDetailsMasked:
      saved.bankDetailsMasked !== false,
  };
}