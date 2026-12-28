// Imports
const mongoose = require("mongoose");
const {
  currencies,
  languages,
  documentLabels,
  DEFAULT_CURRENCY,
  DEFAULT_LANGUAGE,
  DEFAULT_DOCUMENT_LABEL,
} = require("../constants/invoiceOptions");
const { businessTypes } = require("../constants/businessTypes");
const {
  invoiceTemplateKeys,
  defaultInvoiceTemplate,
} = require("../constants/invoiceTemplates");

// Common Text Field
const textField = {
  type: String,
  trim: true,
  default: "",
};

// Private Field Hidden from Default Queries
const privateField = {
  type: String,
  default: "",
  select: false,
};

// Business Details Schema
const detailsSchema = new mongoose.Schema(
  {
    // Account Owner
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "users",
      required: true,
      unique: true,
      immutable: true,
    },

    // Business Information
    businessLogo: textField,
    businessName: {
      type: String,
      required: [true, "Business name is required"],
      trim: true,
    },
    phone: {
      type: String,
      required: [true, "Phone number is required"],
      select: false,
    },
    email: privateField,
    address: privateField,
    city: textField,
    state: textField,
    country: textField,

    // Business Category
    businessType: {
      type: String,
      enum: businessTypes.map((business) => business.key),
      default: null,
      required: function () {
        return this.invoiceSetupCompleted === true;
      },
    },

    // Tax Information
    taxLabel: privateField,
    taxNumber: privateField,

    // Payment Information
    upiId: privateField,
    bankName: privateField,
    accountNumber: privateField,
    ifscSwiftCode: privateField,

    // Document Label
    documentLabel: {
      type: String,
      enum: documentLabels,
      default: DEFAULT_DOCUMENT_LABEL,
    },
    customLabel: {
      ...textField,
      required: function () {
        return this.documentLabel === "Custom";
      },
    },

    // Default Currency and Language
    defaultCurrency: {
      type: String,
      enum: currencies.map((currency) => currency.code),
      default: DEFAULT_CURRENCY,
    },
    invoiceLanguage: {
      type: String,
      enum: languages.map((language) => language.code),
      default: DEFAULT_LANGUAGE,
    },

    // Business Signature
    signature: privateField,

    // Invoice Template
    // Includes Legacy Templates for Existing Profiles
    invoiceTemplate: {
      type: String,
      enum: invoiceTemplateKeys,
      default: defaultInvoiceTemplate,
    },

    // Automatic Invoice Numbering
    invoicePrefix: {
      type: String,
      trim: true,
      uppercase: true,
      default: "INVOICE",
      minlength: [1, "Invoice prefix is required"],
      maxlength: [12, "Invoice prefix cannot exceed 12 characters"],
      match: [
        /^[A-Z0-9]+$/,
        "Invoice prefix can only contain letters and numbers",
      ],
      required: true,
    },

    // Default Invoice Paper Size
    invoicePaperSize: {
      type: String,
      enum: ["A4", "58mm", "80mm"],
      default: "A4",
    },

    // Default Tax Settings
    defaultTaxMode: {
      type: String,
      enum: ["none", "cgst-sgst", "igst"],
      default: "none",
    },
    defaultTaxPricing: {
      type: String,
      enum: ["inclusive", "exclusive"],
      default: "exclusive",
    },

    // Invoice Setup Status
    invoiceSetupCompleted: {
      type: Boolean,
      default: false,
    },
    invoiceSetupCompletedAt: {
      type: Date,
      default: null,
      required: function () {
        return this.invoiceSetupCompleted === true;
      },
    },

    // Terms and Conditions
    termsAccepted: {
      type: Boolean,
      required: true,
      validate: {
        validator: function (value) {
          return value === true;
        },
        message: "Please accept the terms and conditions",
      },
    },
    termsAcceptedAt: {
      type: Date,
      required: true,
    },
    termsVersion: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: true,
    optimisticConcurrency: true,
  },
);

// Export Business Details Model
const Details = mongoose.model("details", detailsSchema);

module.exports = Details;