// Imports
const mongoose = require("mongoose");
const {
  currencies,
  languages,
  DEFAULT_CURRENCY,
  DEFAULT_LANGUAGE,
} = require("../constants/invoiceOptions");
const { businessTypes } = require("../constants/businessTypes");
const {
  invoiceTemplateKeys,
  defaultInvoiceTemplate,
} = require("../constants/invoiceTemplates");

// Common Schema Fields
const textField = {
  type: String,
  trim: true,
  default: "",
};

// Private Fields Hidden from Default Queries
const privateField = {
  type: String,
  default: "",
  select: false,
};

// Money Stored in Smallest Currency Unit
const moneyField = {
  type: Number,
  min: 0,
  default: 0,
  validate: Number.isSafeInteger,
};

// Percentage Stored in Basis Points (18% = 1800)
const percentageField = {
  type: Number,
  min: 0,
  max: 10000,
  default: 0,
  validate: Number.isInteger,
};

// Business Information Snapshot
const businessInfoSchema = new mongoose.Schema(
  {
    businessName: {
      type: String,
      trim: true,
      required: true,
    },
    businessLogo: textField,
    phone: privateField,
    email: privateField,
    address: privateField,
    city: textField,
    state: textField,
    country: textField,
    taxLabel: privateField,
    taxNumber: privateField,
  },
  { _id: false },
);

// Client Information Snapshot
const clientInfoSchema = new mongoose.Schema(
  {
    clientId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    name: textField,
    phone: privateField,
    email: privateField,
    address: privateField,
    state: textField,
    taxNumber: privateField,
    isWalkIn: {
      type: Boolean,
      default: false,
    },
  },
  { _id: false },
);

// Invoice Item Schema
const invoiceItemSchema = new mongoose.Schema({
  itemId: {
    type: mongoose.Schema.Types.ObjectId,
    default: null,
  },
  description: {
    type: String,
    trim: true,
    required: [true, "Item description is required"],
  },
  quantity: {
    type: Number,
    required: true,
    min: 0.000001,
    default: 1,
    validate: Number.isFinite,
  },
  unit: {
    type: String,
    trim: true,
    default: "pcs",
  },
  rate: {
    ...moneyField,
    required: true,
    default: undefined,
  },
  hsnSacCode: textField,

  // Discount and Tax Rates
  discountRate: percentageField,
  taxRate: percentageField,

  // Calculated Item Amounts
  subtotal: moneyField,
  discountAmount: moneyField,
  taxableAmount: moneyField,
  cgstAmount: moneyField,
  sgstAmount: moneyField,
  igstAmount: moneyField,
  taxAmount: moneyField,
  totalAmount: moneyField,

  // Business-Specific Item Fields
  additionalFields: {
    type: Map,
    of: String,
    default: () => ({}),
  },
});

// Payment Information Snapshot
const paymentInfoSchema = new mongoose.Schema(
  {
    upiId: privateField,
    bankName: privateField,
    accountNumber: privateField,
    ifscSwiftCode: privateField,
  },
  { _id: false },
);

// Invoice Totals Schema
const invoiceTotalsSchema = new mongoose.Schema(
  {
    subtotal: moneyField,
    discountAmount: moneyField,
    taxableAmount: moneyField,
    cgstAmount: moneyField,
    sgstAmount: moneyField,
    igstAmount: moneyField,
    totalTax: moneyField,
    totalAmount: moneyField,
  },
  { _id: false },
);

// Main Invoice Schema
const invoiceSchema = new mongoose.Schema(
  {
    // Account Owner
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "users",
      required: true,
      immutable: true,
    },

    // Automatic Invoice Number
    // Example: INVOICE-2026-000001
    invoiceNumber: {
      type: String,
      required: true,
      unique: true,
      immutable: true,
      trim: true,
    },
    invoicePrefix: {
      type: String,
      required: true,
      uppercase: true,
      immutable: true,
      match: /^[A-Z0-9]{1,12}$/,
    },
    invoiceYear: {
      type: Number,
      required: true,
      immutable: true,
      validate: Number.isInteger,
    },
    invoiceSequence: {
      type: Number,
      required: true,
      immutable: true,
      min: 1,
      validate: Number.isSafeInteger,
    },

    // Business Category
    businessType: {
      type: String,
      enum: businessTypes.map((business) => business.key),
      required: true,
    },

    // Invoice Dates
    invoiceDate: {
      type: Date,
      required: true,
      default: Date.now,
    },
    dueDate: {
      type: Date,
      default: null,
    },

    // Invoice Status
    status: {
      type: String,
      enum: ["draft", "issued", "sent", "cancelled"],
      default: "draft",
    },

    // Invoice Appearance
    documentLabel: {
      type: String,
      trim: true,
      default: "Invoice",
    },
    template: {
      type: String,
      enum: invoiceTemplateKeys,
      default: defaultInvoiceTemplate,
    },
    templateVersion: {
      type: Number,
      default: 1,
      min: 1,
      validate: Number.isInteger,
    },

    // Invoice Document Layout
    documentLayout: {
      type: String,
      enum: ["full", "a4", "mobile", "long"],
    },

    // Physical Printing Size
    paperSize: {
      type: String,
      enum: ["A4", "58mm", "80mm"],
      default: "A4",
    },

    // Business Profile Preferences
    currency: {
      type: String,
      enum: currencies.map((currency) => currency.code),
      default: DEFAULT_CURRENCY,
      immutable: true,
    },
    language: {
      type: String,
      enum: languages.map((language) => language.code),
      default: DEFAULT_LANGUAGE,
      immutable: true,
    },

    // Business and Customer Details
    businessInfo: {
      type: businessInfoSchema,
      required: true,
    },
    clientInfo: {
      type: clientInfoSchema,
      default: () => ({}),
    },

    // Tax Settings
    taxMode: {
      type: String,
      enum: ["none", "cgst-sgst", "igst"],
      default: "none",
    },
    taxPricing: {
      type: String,
      enum: ["inclusive", "exclusive"],
      default: "exclusive",
    },
    placeOfSupply: textField,

    // Invoice Items and Totals
    items: {
      type: [invoiceItemSchema],
      default: [],
    },
    totals: {
      type: invoiceTotalsSchema,
      default: () => ({}),
    },

    // Payment Details
    paymentInfo: {
      type: paymentInfoSchema,
      default: () => ({}),
    },

    // Business-Specific Fields
    additionalFields: {
      type: Map,
      of: String,
      default: () => ({}),
    },

    // Notes and Terms
    notes: {
      ...textField,
      maxlength: 3000,
    },
    termsAndConditions: {
      ...textField,
      maxlength: 3000,
    },

    // Business Signature Reference
    signature: privateField,

    // Recurring Invoice Reference
    recurringInvoiceId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },

    // Invoice Activity
    issuedAt: { type: Date, default: null },
    sentAt: { type: Date, default: null },
    cancelledAt: { type: Date, default: null },
    cancellationReason: textField,
  },
  {
    timestamps: true,
    optimisticConcurrency: true,
  },
);

// Database Indexes
invoiceSchema.index({ userId: 1, createdAt: -1 });
invoiceSchema.index({ userId: 1, status: 1, createdAt: -1 });
invoiceSchema.index({ userId: 1, "clientInfo.clientId": 1 });
invoiceSchema.index({ userId: 1, dueDate: 1 });

// Prevent Duplicate Annual Invoice Sequences
invoiceSchema.index(
  { invoiceYear: 1, invoiceSequence: 1 },
  { unique: true },
);

// Export Invoice Model
const Invoice = mongoose.model("invoices", invoiceSchema);

module.exports = Invoice;