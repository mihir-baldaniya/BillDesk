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

const {
  businessTypes,
} = require("../constants/businessTypes");

const {
  invoiceTemplateKeys,
  defaultInvoiceTemplate,
} = require("../constants/invoiceTemplates");

// Business Details Schema
const detailsSchema = new mongoose.Schema(
  {
    // User Relationship
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "users",
      required: true,
      unique: true,
    },

    // Business Information
    businessLogo: {
      type: String,
      default: "",
    },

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

    email: {
      type: String,
      default: "",
      select: false,
    },

    address: {
      type: String,
      default: "",
      select: false,
    },

    city: {
      type: String,
      trim: true,
      default: "",
    },

    state: {
      type: String,
      trim: true,
      default: "",
    },

    country: {
      type: String,
      trim: true,
      default: "",
    },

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
    taxLabel: {
      type: String,
      default: "",
      select: false,
    },

    taxNumber: {
      type: String,
      default: "",
      select: false,
    },

    // Payment Information
    upiId: {
      type: String,
      default: "",
      select: false,
    },

    bankName: {
      type: String,
      default: "",
      select: false,
    },

    accountNumber: {
      type: String,
      default: "",
      select: false,
    },

    ifscSwiftCode: {
      type: String,
      default: "",
      select: false,
    },

    // Invoice Preferences
    documentLabel: {
      type: String,
      enum: documentLabels,
      default: DEFAULT_DOCUMENT_LABEL,
    },

    customLabel: {
      type: String,
      trim: true,
      default: "",
      required: function () {
        return this.documentLabel === "Custom";
      },
    },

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

    signature: {
      type: String,
      default: "",
      select: false,
    },

    // Invoice Template
    invoiceTemplate: {
      type: String,
      enum: invoiceTemplateKeys,
      default: defaultInvoiceTemplate,
    },

    // Invoice Numbering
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

    // Invoice Paper Format
    invoicePaperSize: {
      type: String,
      enum: ["A4", "58mm", "80mm"],
      default: "A4",
    },

    // Default Tax Mode
    defaultTaxMode: {
      type: String,
      enum: ["none", "cgst-sgst", "igst"],
      default: "none",
    },

    // Default Tax Pricing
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

// Business Details Model
const Details = mongoose.model("details", detailsSchema);

module.exports = Details;