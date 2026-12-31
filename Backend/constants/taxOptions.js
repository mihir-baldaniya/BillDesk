// Imports
const { getCountry } = require("./countries");

// Default Tax Settings
const DEFAULT_TAX_MODE = "none";
const DEFAULT_TAX_PRICING = "exclusive";
const DEFAULT_TAX_REGISTRATION_STATUS = "unknown";

// Tax Identification Types
const taxIdTypes = [
  {
    key: "gstin",
    name: "GSTIN",
    fullName: "Goods and Services Tax Identification Number",
  },
  {
    key: "vat",
    name: "VAT No.",
    fullName: "Value Added Tax Registration Number",
  },
  {
    key: "trn",
    name: "TRN",
    fullName: "Tax Registration Number",
  },
  {
    key: "pan",
    name: "PAN",
    fullName: "Permanent Account Number",
  },
  {
    key: "ein",
    name: "EIN",
    fullName: "Employer Identification Number",
  },
  {
    key: "abn",
    name: "ABN",
    fullName: "Australian Business Number",
  },
  {
    key: "bn",
    name: "BN",
    fullName: "Business Number",
  },
  {
    key: "gst-hst",
    name: "GST/HST No.",
    fullName: "GST/HST Registration Account Number",
  },
  {
    key: "state-tax-id",
    name: "State Tax ID",
    fullName: "State Tax Identification Number",
  },
  {
    key: "tin",
    name: "TIN",
    fullName: "Taxpayer Identification Number",
  },
  {
    key: "custom",
    name: "Tax ID",
    fullName: "Custom Tax Identification Number",
  },
];

// Tax Types
const taxTypes = [
  {
    key: "gst",
    name: "GST",
    fullName: "Goods and Services Tax",
  },
  {
    key: "vat",
    name: "VAT",
    fullName: "Value Added Tax",
  },
  {
    key: "hst",
    name: "HST",
    fullName: "Harmonized Sales Tax",
  },
  {
    key: "sales-tax",
    name: "Sales Tax",
    fullName: "Sales Tax",
  },
  {
    key: "custom",
    name: "Custom Tax",
    fullName: "Custom Tax",
  },
];

// Existing Invoice Tax Modes
const taxModes = [
  {
    key: "none",
    name: "No Tax",
  },
  {
    key: "cgst-sgst",
    name: "CGST + SGST",
  },
  {
    key: "igst",
    name: "IGST",
  },
];

// Tax Pricing Options
const taxPricingOptions = [
  {
    key: "exclusive",
    name: "Tax Exclusive",
  },
  {
    key: "inclusive",
    name: "Tax Inclusive",
  },
];

// Tax Registration Status
const taxRegistrationStatuses = [
  {
    key: "unknown",
    name: "Not Specified",
  },
  {
    key: "registered",
    name: "Registered",
  },
  {
    key: "not_registered",
    name: "Not Registered",
  },
];

// Tax Treatment Options
const taxTreatmentOptions = [
  {
    key: "taxable",
    name: "Taxable",
  },
  {
    key: "exempt",
    name: "Tax Exempt",
  },
  {
    key: "zero-rated",
    name: "Zero Rated",
  },
  {
    key: "out-of-scope",
    name: "Out of Scope",
  },
];

// Country Tax Configuration
const countryTaxConfigurations = {
  IN: {
    taxName: "GST",
    taxTypeKeys: ["gst", "custom"],
    taxIdTypeKeys: ["gstin", "pan", "custom"],
    taxModeKeys: ["none", "cgst-sgst", "igst"],
  },

  GB: {
    taxName: "VAT",
    taxTypeKeys: ["vat", "custom"],
    taxIdTypeKeys: ["vat", "custom"],
    taxModeKeys: ["none"],
  },

  AE: {
    taxName: "VAT",
    taxTypeKeys: ["vat", "custom"],
    taxIdTypeKeys: ["trn", "custom"],
    taxModeKeys: ["none"],
  },

  US: {
    taxName: "Sales Tax",
    taxTypeKeys: ["sales-tax", "custom"],
    taxIdTypeKeys: ["ein", "state-tax-id", "custom"],
    taxModeKeys: ["none"],
  },

  AU: {
    taxName: "GST",
    taxTypeKeys: ["gst", "custom"],
    taxIdTypeKeys: ["abn", "custom"],
    taxModeKeys: ["none"],
  },

  CA: {
    taxName: "GST/HST",
    taxTypeKeys: ["gst", "hst", "custom"],
    taxIdTypeKeys: ["gst-hst", "bn", "custom"],
    taxModeKeys: ["none"],
  },

  DE: {
    taxName: "VAT",
    taxTypeKeys: ["vat", "custom"],
    taxIdTypeKeys: ["vat", "custom"],
    taxModeKeys: ["none"],
  },

  FR: {
    taxName: "VAT",
    taxTypeKeys: ["vat", "custom"],
    taxIdTypeKeys: ["vat", "custom"],
    taxModeKeys: ["none"],
  },
};

// Default Configuration for Other Countries
const defaultTaxConfiguration = {
  taxName: "Tax",
  taxTypeKeys: ["custom"],
  taxIdTypeKeys: ["tin", "custom"],
  taxModeKeys: ["none"],
};

// Get Tax Identification Type
function getTaxIdType(key) {
  if (typeof key !== "string") {
    return null;
  }

  return (
    taxIdTypes.find(
      (item) => item.key === key.trim().toLowerCase(),
    ) || null
  );
}

// Get Country Tax Configuration
function getTaxOptions(countryCode) {
  const country = getCountry(countryCode);

  if (!country) {
    return null;
  }

  const configuration =
    countryTaxConfigurations[country.code] ||
    defaultTaxConfiguration;

  return {
    countryCode: country.code,
    countryName: country.name,
    taxName: configuration.taxName,

    taxTypes: configuration.taxTypeKeys.map((key) =>
      taxTypes.find((item) => item.key === key),
    ).filter(Boolean),

    taxIdTypes: configuration.taxIdTypeKeys.map((key) =>
      taxIdTypes.find((item) => item.key === key),
    ).filter(Boolean),

    taxModes: configuration.taxModeKeys.map((key) =>
      taxModes.find((item) => item.key === key),
    ).filter(Boolean),

    taxPricingOptions,
    taxRegistrationStatuses,
    taxTreatmentOptions,

    defaultTaxMode: DEFAULT_TAX_MODE,
    defaultTaxPricing: DEFAULT_TAX_PRICING,
    defaultTaxRegistrationStatus:
      DEFAULT_TAX_REGISTRATION_STATUS,

    taxNumberRequired: false,
    defaultTaxEnabled: false,
    taxRates: [],
    allowsCustomTax: true,
  };
}

// Validate Country Tax Identification Type
function isValidTaxIdType(countryCode, taxIdType) {
  const configuration = getTaxOptions(countryCode);
  const identifier = getTaxIdType(taxIdType);

  if (!configuration || !identifier) {
    return false;
  }

  return configuration.taxIdTypes.some(
    (item) => item.key === identifier.key,
  );
}

// Export Tax Configuration
module.exports = {
  DEFAULT_TAX_MODE,
  DEFAULT_TAX_PRICING,
  DEFAULT_TAX_REGISTRATION_STATUS,
  taxIdTypes,
  taxTypes,
  taxModes,
  taxPricingOptions,
  taxRegistrationStatuses,
  taxTreatmentOptions,
  countryTaxConfigurations,
  getTaxIdType,
  getTaxOptions,
  isValidTaxIdType,
};