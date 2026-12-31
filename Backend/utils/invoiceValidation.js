// Imports
const {
  selectableInvoiceTemplateKeys,
} = require("../constants/invoiceTemplates");

const { getCountry } = require("../constants/countries");
const { getTaxOptions } = require("../constants/taxOptions");
const { validateTaxNumber } = require("./taxValidation");
const { decryptData } = require("./encryption");

// Allowed Invoice Fields
const invoiceFields = [
  "invoiceDate",
  "dueDate",
  "template",
  "documentLayout",
  "paperSize",
  "currency",
  "language",
  "taxMode",
  "taxPricing",
  "placeOfSupply",
  "clientInfo",
  "items",
  "additionalFields",
  "notes",
  "termsAndConditions",
];

// Supported Tax Settings
const taxModes = ["none", "cgst-sgst", "igst"];
const taxPricingOptions = ["inclusive", "exclusive"];

// Custom Validation Error
class InvoiceInputError extends Error {
  constructor(message) {
    super(message);
    this.name = "InvoiceInputError";
  }
}

// Validate Object
function validateObject(value, message) {
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value) ||
    ![Object.prototype, null].includes(
      Object.getPrototypeOf(value),
    )
  ) {
    throw new InvoiceInputError(message);
  }
}

// Validate Invoice Request
function validateInvoiceBody(body) {
  validateObject(body, "Invalid invoice information");

  if (Object.keys(body).length === 0) {
    throw new InvoiceInputError("Provide invoice information");
  }

  for (const field of Object.keys(body)) {
    if (!invoiceFields.includes(field)) {
      throw new InvoiceInputError(`Invalid invoice field: ${field}`);
    }
  }
}

// Validate MongoDB ID
function validateId(id, field) {
  if (id == null || id === "") {
    return null;
  }

  if (
    typeof id !== "string" ||
    !/^[a-fA-F0-9]{24}$/.test(id)
  ) {
    throw new InvoiceInputError(`Invalid ${field}`);
  }

  return id.toLowerCase();
}

// Get Required Invoice ID
function getInvoiceId(req) {
  const id = validateId(req.params.id, "invoice ID");

  if (id === null) {
    throw new InvoiceInputError("Invoice ID is required");
  }

  return id;
}

// Validate Text
function validateText(value, field, maxLength = 500) {
  const text = value ?? "";

  if (typeof text !== "string") {
    throw new InvoiceInputError(`Invalid ${field}`);
  }

  if (text.length > maxLength) {
    throw new InvoiceInputError(`${field} is too long`);
  }

  return text.trim();
}

// Validate Date
function validateDate(value, field) {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    throw new InvoiceInputError(`Invalid ${field}`);
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    throw new InvoiceInputError(`Invalid ${field}`);
  }

  return date;
}

// Validate Optional Phone Number
function validatePhone(value) {
  const phone = validateText(value, "client phone", 30);

  if (!phone) {
    return "";
  }

  if (!/^\+?[\d\s()-]+$/.test(phone)) {
    throw new InvoiceInputError("Invalid client phone number");
  }

  const digits = phone.replace(/\D/g, "");

  if (!/^\d{7,15}$/.test(digits)) {
    throw new InvoiceInputError("Invalid client phone number");
  }

  return phone;
}

// Validate Email Address
function validateEmail(value) {
  const email = validateText(value, "client email", 254);

  if (!email) {
    return "";
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new InvoiceInputError("Invalid client email");
  }

  return email;
}

// Validate Additional Business Fields
function validateAdditionalFields(fields, allowedFields) {
  if (fields == null) {
    return {};
  }

  validateObject(fields, "Invalid additional fields");

  const result = {};

  for (const [name, value] of Object.entries(fields)) {
    if (
      ["__proto__", "constructor", "prototype"].includes(name)
    ) {
      throw new InvoiceInputError("Invalid business field");
    }

    const exists = allowedFields.some(
      (field) => field.name === name,
    );

    if (!exists) {
      throw new InvoiceInputError(`Invalid business field: ${name}`);
    }

    result[name] = validateText(value, name);
  }

  return result;
}

// Validate Invoice Template
function validateTemplate(value, currentTemplate) {
  const template = validateText(value, "invoice template", 50);

  // Preserve Existing Elegant Invoices
  if (
    template === "elegant" &&
    currentTemplate === "elegant"
  ) {
    return template;
  }

  if (!selectableInvoiceTemplateKeys.includes(template)) {
    throw new InvoiceInputError("Invalid invoice template");
  }

  return template;
}

// Get Available Tax Modes
function getAvailableInvoiceTaxModes(
  business = {},
  allowLegacy = false,
) {
  if (!business.countryCode) {
    return allowLegacy ? [...taxModes] : ["none"];
  }

  const country = getCountry(business.countryCode);

  if (!country) {
    throw new InvoiceInputError("Invalid business country");
  }

  const configuration = getTaxOptions(country.code);

  const availableModes = configuration.taxModes
    .map((item) => item.key)
    .filter((mode) => taxModes.includes(mode));

  // Current GST Calculation Support
  if (country.code !== "IN") {
    return ["none"];
  }

  // Validate GST Registration Information
  if (
    business.taxRegistrationStatus !== "registered" ||
    business.taxIdType !== "gstin" ||
    business.taxType !== "gst"
  ) {
    return ["none"];
  }

  const taxNumber = decryptData(business.taxNumber);

  if (!taxNumber) {
    return ["none"];
  }

  const validation = validateTaxNumber(
    taxNumber,
    "gstin",
    country.code,
  );

  if (!validation.status) {
    return ["none"];
  }

  return availableModes;
}

// Validate Invoice Tax Settings
function validateInvoiceTaxSettings(
  business,
  taxMode,
  taxPricing,
  allowLegacy = false,
) {
  if (!taxModes.includes(taxMode)) {
    throw new InvoiceInputError("Invalid tax mode");
  }

  if (!taxPricingOptions.includes(taxPricing)) {
    throw new InvoiceInputError("Invalid tax pricing");
  }

  if (!business.countryCode && !allowLegacy) {
    throw new InvoiceInputError("Business country is required");
  }

  // Validate Country Configuration
  if (business.countryCode) {
    const country = getCountry(business.countryCode);

    if (!country) {
      throw new InvoiceInputError("Invalid business country");
    }

    const configuration = getTaxOptions(country.code);

    const validPricing = configuration.taxPricingOptions.some(
      (item) => item.key === taxPricing,
    );

    if (!validPricing) {
      throw new InvoiceInputError(
        "Tax pricing is unsupported for the selected country",
      );
    }
  }

  if (taxMode === "none") {
    return;
  }

  const availableModes = getAvailableInvoiceTaxModes(
    business,
    allowLegacy,
  );

  if (!availableModes.includes(taxMode)) {
    throw new InvoiceInputError(
      business.countryCode === "IN"
        ? "GST registration details and a correctly formatted GSTIN are required"
        : "Tax mode is unsupported for the selected country",
    );
  }
}

// Protect Currency and Language Preferences
function validateLockedPreferences(body, invoice) {
  const fields = ["currency", "language"];

  for (const field of fields) {
    if (
      Object.hasOwn(body, field) &&
      body[field] !== invoice[field]
    ) {
      throw new InvoiceInputError(`${field} cannot be changed`);
    }
  }
}

// Validate Pagination Number
function validatePageNumber(value, field) {
  if (
    typeof value !== "string" ||
    !/^\d+$/.test(value)
  ) {
    throw new InvoiceInputError(`Invalid ${field}`);
  }

  const number = Number(value);

  if (!Number.isSafeInteger(number) || number < 1) {
    throw new InvoiceInputError(`Invalid ${field}`);
  }

  return number;
}

// Export Validation Functions
module.exports = {
  InvoiceInputError,
  validateObject,
  validateInvoiceBody,
  validateId,
  getInvoiceId,
  validateText,
  validateDate,
  validatePhone,
  validateEmail,
  validateAdditionalFields,
  validateTemplate,
  getAvailableInvoiceTaxModes,
  validateInvoiceTaxSettings,
  validateLockedPreferences,
  validatePageNumber,
};