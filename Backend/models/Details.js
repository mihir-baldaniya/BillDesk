// Imports
const mongoose = require("mongoose");
const {
  currencies,
  languages,
  appLanguages,
  documentLabels,
  DEFAULT_CURRENCY,
  DEFAULT_LANGUAGE,
  DEFAULT_APP_LANGUAGE,
  DEFAULT_DOCUMENT_LABEL,
} = require("../constants/invoiceOptions");
const { businessTypes } = require("../constants/businessTypes");
const { countries } = require("../constants/countries");
const {
  taxIdTypes,
  taxTypes,
  taxRegistrationStatuses,
  DEFAULT_TAX_MODE,
  DEFAULT_TAX_PRICING,
  DEFAULT_TAX_REGISTRATION_STATUS,
} = require("../constants/taxOptions");
const {
  defaultPaymentVisibility,
} = require("../constants/bankingOptions");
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
// Private Field
const privateField = {
  type: String,
  default: "",
  select: false,
};
// Country Field
const countryField = {
  type: String,
  trim: true,
  uppercase: true,
  enum: ["", ...countries.map((country) => country.code)],
  default: "",
};
// Business Setup Statuses
const setupStatuses = [
  "not_started",
  "in_progress",
  "skipped",
  "completed",
];
// Check Required Business Information
function requiresBusinessInformation() {
  return (
    !this.setupStatus ||
    this.setupStatus === "completed" ||
    this.invoiceSetupCompleted === true
  );
}
// Payment Visibility Schema
const paymentVisibilitySchema = new mongoose.Schema(
  {
    showBankDetails: {
      type: Boolean,
      default: defaultPaymentVisibility.showBankDetails,
    },
    showUpiId: {
      type: Boolean,
      default: defaultPaymentVisibility.showUpiId,
    },
    showPaymentInstructions: {
      type: Boolean,
      default: defaultPaymentVisibility.showPaymentInstructions,
    },
  },
  {
    _id: false,
  },
);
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
      trim: true,
      default: "",
      maxlength: [150, "Business name cannot exceed 150 characters"],
      required: [
        requiresBusinessInformation,
        "Business name is required",
      ],
    },
    ownerName: privateField,
    phone: privateField,
    email: privateField,
    website: textField,
    phoneCountryCode: countryField,
    // Business Category
    businessType: {
      type: String,
      enum: businessTypes.map((business) => business.key),
      default: null,
      required: function () {
        return (
          this.setupStatus === "completed" ||
          this.invoiceSetupCompleted === true
        );
      },
    },
    // Country Configuration
    country: textField,
    countryCode: {
      ...countryField,
      required: function () {
        return this.setupStatus === "completed";
      },
    },
    // Business Address
    address: privateField,
    addressLine2: privateField,
    city: textField,
    state: textField,
    postalCode: privateField,
    // Tax Information
    taxLabel: privateField,
    taxNumber: privateField,
    taxIdType: {
      type: String,
      enum: ["", ...taxIdTypes.map((item) => item.key)],
      default: "",
    },
    taxType: {
      type: String,
      enum: ["", ...taxTypes.map((item) => item.key)],
      default: "",
    },
    taxRegistrationStatus: {
      type: String,
      enum: taxRegistrationStatuses.map((item) => item.key),
      default: DEFAULT_TAX_REGISTRATION_STATUS,
    },
    // Banking Information
    bankCountryCode: countryField,
    accountHolderName: privateField,
    bankName: privateField,
    branchName: privateField,
    accountType: privateField,
    accountNumber: privateField,
    // International Banking Identifiers
    ifscCode: privateField,
    swiftCode: privateField,
    iban: privateField,
    routingNumber: privateField,
    sortCode: privateField,
    bsbCode: privateField,
    institutionNumber: privateField,
    transitNumber: privateField,
    // Payment Information
    upiId: privateField,
    paymentInstructions: privateField,
    // Legacy Banking Field
    ifscSwiftCode: privateField,
    // Invoice Payment Visibility
    paymentVisibility: {
      type: paymentVisibilitySchema,
      default: undefined,
    },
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
    // Currency Preferences
    defaultCurrency: {
      type: String,
      enum: currencies.map((currency) => currency.code),
      default: DEFAULT_CURRENCY,
    },
    displayCurrency: {
      type: String,
      enum: ["", ...currencies.map((currency) => currency.code)],
      default: "",
    },
    // Language Preferences
    appLanguage: {
      type: String,
      enum: appLanguages.map((language) => language.code),
      default: DEFAULT_APP_LANGUAGE,
    },
    invoiceLanguage: {
      type: String,
      enum: languages.map((language) => language.code),
      default: DEFAULT_LANGUAGE,
    },
    // Regional Preferences
    locale: textField,
    dateFormat: {
      type: String,
      enum: [
        "locale",
        "DD/MM/YYYY",
        "MM/DD/YYYY",
        "YYYY-MM-DD",
      ],
      default: "locale",
    },
    // Business Signature
    signature: privateField,
    showSignatureOnInvoice: {
      type: Boolean,
      default: undefined,
    },
    // Invoice Template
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
    // Invoice Paper Size
    invoicePaperSize: {
      type: String,
      enum: ["A4", "58mm", "80mm"],
      default: "A4",
    },
    // Default Tax Settings
    defaultTaxMode: {
      type: String,
      enum: ["none", "cgst-sgst", "igst"],
      default: DEFAULT_TAX_MODE,
    },
    defaultTaxPricing: {
      type: String,
      enum: ["inclusive", "exclusive"],
      default: DEFAULT_TAX_PRICING,
    },
    // Business Setup Status
    setupStatus: {
      type: String,
      enum: setupStatuses,
      default: undefined,
    },
    currentStep: {
      type: Number,
      min: 1,
      max: 4,
      default: 1,
      validate: {
        validator: Number.isInteger,
        message: "Invalid business setup step",
      },
    },
    completedSteps: {
      type: [
        {
          type: Number,
          enum: [1, 2, 3, 4],
        },
      ],
      default: [],
      validate: {
        validator: function (steps) {
          return new Set(steps).size === steps.length;
        },
        message: "Completed steps cannot contain duplicates",
      },
    },
    setupCompletedAt: {
      type: Date,
      default: null,
      required: function () {
        return this.setupStatus === "completed";
      },
    },
    setupSkippedAt: {
      type: Date,
      default: null,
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
      default: false,
      required: requiresBusinessInformation,
      validate: {
        validator: function (value) {
          if (requiresBusinessInformation.call(this)) {
            return value === true;
          }
          return true;
        },
        message: "Please accept the terms and conditions",
      },
    },
    termsAcceptedAt: {
      type: Date,
      default: null,
      required: function () {
        return this.termsAccepted === true;
      },
    },
    termsVersion: {
      type: String,
      trim: true,
      default: "",
      required: function () {
        return this.termsAccepted === true;
      },
    },
    // Database Schema Version
    schemaVersion: {
      type: Number,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: "Invalid schema version",
      },
      default: undefined,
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