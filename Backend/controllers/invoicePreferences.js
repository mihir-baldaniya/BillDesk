// Imports
const Details = require("../models/Details");

const {
  businessTypes,
} = require("../constants/businessTypes");

const {
  invoiceTemplates,
  defaultInvoiceTemplate,
} = require("../constants/invoiceTemplates");

// Allowed Invoice Preference Fields
const allowedFields = [
  "businessType",
  "invoiceTemplate",
  "invoicePrefix",
  "invoicePaperSize",
  "defaultTaxMode",
  "defaultTaxPricing",
];

// Return Invoice Preference Data
function getPreferenceData(details) {
  return {
    businessType: details.businessType,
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

// GET - Available Invoice Options
function handleInvoiceOptions(req, resp) {
  return resp.status(200).json({
    status: true,
    message: "Invoice options fetched successfully",
    data: {
      businessTypes,
      invoiceTemplates,
      defaultInvoiceTemplate,
      paperSizes: ["A4", "58mm", "80mm"],
      taxModes: ["none", "cgst-sgst", "igst"],
      taxPricingOptions: ["inclusive", "exclusive"],
    },
  });
}

// GET - User Invoice Preferences
async function handleInvoicePreferencesGet(req, resp) {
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
    console.error("Invoice Preferences Error:", error.name);

    return resp.status(500).json({
      status: false,
      message: "Failed to fetch invoice preferences",
    });
  }
}

// Common Logic - Save Invoice Preferences
async function saveInvoicePreferences(req, resp, isSetup) {
  try {
    // Validate Request Body
    if (
      !req.body ||
      typeof req.body !== "object" ||
      Array.isArray(req.body) ||
      Object.keys(req.body).length === 0
    ) {
      return resp.status(400).json({
        status: false,
        message: "Provide invoice preferences",
      });
    }

    // Validate Preference Fields
    const updates = {};

    for (const [field, value] of Object.entries(req.body)) {
      if (!allowedFields.includes(field)) {
        return resp.status(400).json({
          status: false,
          message: "Invalid invoice preference field",
        });
      }

      if (typeof value !== "string" || !value.trim()) {
        return resp.status(400).json({
          status: false,
          message: `Invalid ${field}`,
        });
      }

      updates[field] = value.trim();
    }

    // Find User Business Profile
    const result = await Details.findOne({
      userId: req.user.id,
    });

    if (!result) {
      return resp.status(404).json({
        status: false,
        message: "Please complete your business profile first",
      });
    }

    // Check Existing Invoice Setup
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

    // Complete First-Time Invoice Setup
    if (isSetup) {
      if (!updates.businessType || !updates.invoiceTemplate) {
        return resp.status(400).json({
          status: false,
          message: "Business type and invoice template are required",
        });
      }

      updates.invoiceSetupCompleted = true;
      updates.invoiceSetupCompletedAt = new Date();
    }

    // Update and Save Invoice Preferences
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
    // Handle Invalid Schema Values
    if (error.name === "ValidationError") {
      return resp.status(400).json({
        status: false,
        message: "Please provide valid invoice preferences",
      });
    }

    // Handle Simultaneous Updates
    if (error.name === "VersionError") {
      return resp.status(409).json({
        status: false,
        message: "Preferences have changed. Please refresh and try again",
      });
    }

    // Handle Unexpected Server Errors
    console.error("Invoice Preferences Save Error:", error.name);

    return resp.status(500).json({
      status: false,
      message: "Failed to save invoice preferences",
    });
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

// API overview
// Method	Endpoint	Main purpose
// GET	/invoice/options	Get available business categories and templates
// GET	/invoice/preferences	Get user's saved invoice preferences
// POST	/invoice/setup	Complete first-time invoice setup
// PUT	/invoice/preferences	Update existing invoice preferences