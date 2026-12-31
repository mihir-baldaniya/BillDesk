// Imports
const Details = require("../models/Details");

const { businessTypes } = require("../constants/businessTypes");

const {
  invoiceTemplates,
  defaultInvoiceTemplate,
} = require("../constants/invoiceTemplates");

const {
  validateObject,
  validateTemplate,
  getAvailableInvoiceTaxModes,
  validateInvoiceTaxSettings,
  InvoiceInputError,
} = require("../utils/invoiceValidation");

// Allowed Invoice Preference Fields
const allowedFields = [
  "businessType",
  "invoiceTemplate",
  "invoicePrefix",
  "invoicePaperSize",
  "defaultTaxMode",
  "defaultTaxPricing",
];

// Check Legacy Business Profile
function isLegacyProfile(details) {
  return (
    details.setupStatus == null &&
    details.schemaVersion == null
  );
}

// Return Invoice Preference Data
function getPreferenceData(details) {
  return {
    businessType: details.businessType,
    countryCode: details.countryCode || "",
    invoiceTemplate: details.invoiceTemplate,
    invoicePrefix: details.invoicePrefix,
    invoicePaperSize: details.invoicePaperSize,
    defaultTaxMode: details.defaultTaxMode,
    defaultTaxPricing: details.defaultTaxPricing,
    defaultCurrency: details.defaultCurrency,
    invoiceLanguage: details.invoiceLanguage,
    invoiceSetupCompleted: details.invoiceSetupCompleted,
    invoiceSetupCompletedAt: details.invoiceSetupCompletedAt,
  };
}

// Common Error Handling
function handleError(resp, error, message) {
  if (error.name === "InvoiceInputError") {
    return resp.status(400).json({
      status: false,
      message: error.message,
    });
  }

  if (error.name === "ValidationError") {
    return resp.status(400).json({
      status: false,
      message: "Please provide valid invoice preferences",
    });
  }

  if (
    ["VersionError", "DocumentNotFoundError"].includes(error.name)
  ) {
    return resp.status(409).json({
      status: false,
      message: "Preferences have changed. Please try again",
    });
  }

  console.error(message, error.name);

  return resp.status(500).json({
    status: false,
    message,
  });
}

// GET - Available Invoice Options
async function handleInvoiceOptions(req, resp) {
  resp.set("Cache-Control", "no-store");

  try {
    const result = await Details.findOne({
      userId: req.user.id,
    }).select("+taxNumber");

    const availableTaxModes = result
      ? getAvailableInvoiceTaxModes(
          result,
          isLegacyProfile(result),
        )
      : ["none"];

    return resp.status(200).json({
      status: true,
      message: "Invoice options fetched successfully",
      data: {
        businessTypes,
        invoiceTemplates,
        defaultInvoiceTemplate,
        paperSizes: ["A4", "58mm", "80mm"],
        taxModes: availableTaxModes,
        taxPricingOptions: ["inclusive", "exclusive"],
      },
    });
  } catch (error) {
    return handleError(
      resp,
      error,
      "Failed to fetch invoice options",
    );
  }
}

// GET - User Invoice Preferences
async function handleInvoicePreferencesGet(req, resp) {
  resp.set("Cache-Control", "no-store");

  try {
    const result = await Details.findOne({
      userId: req.user.id,
    });

    if (!result) {
      return resp.status(404).json({
        status: false,
        message: "Please complete your business profile first",
      });
    }

    return resp.status(200).json({
      status: true,
      message: "Invoice preferences fetched successfully",
      data: getPreferenceData(result),
    });
  } catch (error) {
    return handleError(
      resp,
      error,
      "Failed to fetch invoice preferences",
    );
  }
}

// Common Logic - Save Invoice Preferences
async function saveInvoicePreferences(req, resp, isSetup) {
  resp.set("Cache-Control", "no-store");

  try {
    // Validate Request Body
    validateObject(req.body, "Invalid invoice preferences");

    if (Object.keys(req.body).length === 0) {
      throw new InvoiceInputError("Provide invoice preferences");
    }

    const updates = {};

    // Validate Preference Fields
    for (const [field, value] of Object.entries(req.body)) {
      if (!allowedFields.includes(field)) {
        throw new InvoiceInputError(
          `Invalid invoice preference field: ${field}`,
        );
      }

      if (
        typeof value !== "string" ||
        !value.trim() ||
        value.length > 100
      ) {
        throw new InvoiceInputError(`Invalid ${field}`);
      }

      updates[field] = value.trim();
    }

    // Find Business Profile
    const result = await Details.findOne({
      userId: req.user.id,
    }).select("+taxNumber");

    if (!result) {
      return resp.status(404).json({
        status: false,
        message: "Please complete your business profile first",
      });
    }

    const legacyProfile = isLegacyProfile(result);

    // Check Business Setup
    if (!legacyProfile && result.setupStatus !== "completed") {
      return resp.status(409).json({
        status: false,
        message: "Please complete your business setup first",
      });
    }

    // Check Invoice Setup
    if (isSetup && result.invoiceSetupCompleted) {
      return resp.status(409).json({
        status: false,
        message: "Invoice setup already completed",
      });
    }

    if (!isSetup && !result.invoiceSetupCompleted) {
      return resp.status(409).json({
        status: false,
        message: "Please complete invoice setup first",
      });
    }

    // Validate Selected Template
    if (Object.hasOwn(updates, "invoiceTemplate")) {
      updates.invoiceTemplate = validateTemplate(
        updates.invoiceTemplate,
        result.invoiceTemplate,
      );
    }

    // Validate Country-Specific Tax Settings
    const taxMode =
      updates.defaultTaxMode ?? result.defaultTaxMode;

    const taxPricing =
      updates.defaultTaxPricing ?? result.defaultTaxPricing;

    validateInvoiceTaxSettings(
      result,
      taxMode,
      taxPricing,
      legacyProfile,
    );

    // Complete First-Time Invoice Setup
    if (isSetup) {
      if (!updates.businessType || !updates.invoiceTemplate) {
        throw new InvoiceInputError(
          "Business type and invoice template are required",
        );
      }

      updates.invoiceSetupCompleted = true;
      updates.invoiceSetupCompletedAt = new Date();
    }

    // Update Invoice Preferences
    result.set(updates);

    await result.save();

    return resp.status(200).json({
      status: true,
      message: isSetup
        ? "Invoice setup completed successfully"
        : "Invoice preferences updated successfully",
      data: getPreferenceData(result),
    });
  } catch (error) {
    return handleError(
      resp,
      error,
      "Failed to save invoice preferences",
    );
  }
}

// POST - Complete Invoice Setup
async function handleInvoiceSetup(req, resp) {
  return saveInvoicePreferences(req, resp, true);
}

// PUT - Update Invoice Preferences
async function handleInvoicePreferencesUpdate(req, resp) {
  return saveInvoicePreferences(req, resp, false);
}

// Export Controllers
module.exports = {
  handleInvoiceOptions,
  handleInvoicePreferencesGet,
  handleInvoiceSetup,
  handleInvoicePreferencesUpdate,
};