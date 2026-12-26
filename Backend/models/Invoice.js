// Imports
const mongoose = require("mongoose");

const {
  currencies,
  languages,
  DEFAULT_CURRENCY,
  DEFAULT_LANGUAGE,
} = require("../constants/invoiceOptions");

const {
  businessTypes,
} = require("../constants/businessTypes");

const {
  invoiceTemplateKeys,
  defaultInvoiceTemplate,
} = require("../constants/invoiceTemplates");

// Common Monetary Field
// Store money in the smallest currency unit to avoid decimal errors.
const moneyField = {
  type: Number,
  min: 0,
  default: 0,
  validate: Number.isSafeInteger,
};

// Business Information Schema
// Stores business details at the time of invoice creation.
const businessInfoSchema = new mongoose.Schema(
  {
    businessName: {
      type: String,
      required: true,
      trim: true,
    },

    businessLogo: { type: String, default: "" },

    phone: { type: String, default: "", select: false },

    email: { type: String, default: "", select: false },

    address: { type: String, default: "", select: false },

    city: { type: String, default: "", trim: true },

    state: { type: String, default: "", trim: true },

    country: { type: String, default: "", trim: true },

    taxLabel: { type: String, default: "", select: false },

    taxNumber: { type: String, default: "", select: false },
  },
  { _id: false },
);

// Client Information Schema
// Stores customer details and supports walk-in customers.
const clientInfoSchema = new mongoose.Schema(
  {
    clientId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },

    name: { type: String, default: "", trim: true },

    phone: { type: String, default: "", select: false },

    email: { type: String, default: "", select: false },

    address: { type: String, default: "", select: false },

    state: { type: String, default: "", trim: true },

    taxNumber: { type: String, default: "", select: false },

    isWalkIn: { type: Boolean, default: false },
  },
  { _id: false },
);

// Invoice Item Schema
// Stores individual products or services added to an invoice.
const invoiceItemSchema = new mongoose.Schema({
  // Product or Service Reference
  itemId: {
    type: mongoose.Schema.Types.ObjectId,
    default: null,
  },

  // Item Information
  description: {
    type: String,
    required: [true, "Item description is required"],
    trim: true,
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

  hsnSacCode: {
    type: String,
    trim: true,
    default: "",
  },

  // Discount and Tax Rates
  // Percentages are stored in basis points (18% = 1800).
  discountRate: {
    type: Number,
    min: 0,
    max: 10000,
    default: 0,
    validate: Number.isInteger,
  },

  taxRate: {
    type: Number,
    min: 0,
    max: 10000,
    default: 0,
    validate: Number.isInteger,
  },

  // Calculated Item Amounts
  subtotal: moneyField,

  discountAmount: moneyField,

  taxableAmount: moneyField,

  cgstAmount: moneyField,

  sgstAmount: moneyField,

  igstAmount: moneyField,

  taxAmount: moneyField,

  totalAmount: moneyField,

  // Fields Based on Business Category
  additionalFields: {
    type: Map,
    of: String,
    default: () => ({}),
  },
});

// Payment Information Schema
// Stores business UPI and bank details for invoice payments.
const paymentInfoSchema = new mongoose.Schema(
  {
    upiId: { type: String, default: "", select: false },

    bankName: { type: String, default: "", select: false },

    accountNumber: { type: String, default: "", select: false },

    ifscSwiftCode: { type: String, default: "", select: false },
  },
  { _id: false },
);

// Invoice Totals Schema
// Stores the final calculated amounts of all invoice items.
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
    // User Relationship
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "users",
      required: true,
      immutable: true,
    },

    // Invoice Identification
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

    // Invoice Appearance and Preferences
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

    paperSize: {
      type: String,
      enum: ["A4", "58mm", "80mm"],
      default: "A4",
    },

    currency: {
      type: String,
      enum: currencies.map((currency) => currency.code),
      default: DEFAULT_CURRENCY,
    },

    language: {
      type: String,
      enum: languages.map((language) => language.code),
      default: DEFAULT_LANGUAGE,
    },

    // Business Information
    businessInfo: {
      type: businessInfoSchema,
      required: true,
    },

    // Customer Information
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

    placeOfSupply: {
      type: String,
      trim: true,
      default: "",
    },

    // Products and Services
    items: {
      type: [invoiceItemSchema],
      default: [],
    },

    // Final Invoice Calculation
    totals: {
      type: invoiceTotalsSchema,
      default: () => ({}),
    },

    // UPI and Bank Information
    paymentInfo: {
      type: paymentInfoSchema,
      default: () => ({}),
    },

    // Business-Specific Invoice Fields
    additionalFields: {
      type: Map,
      of: String,
      default: () => ({}),
    },

    // Notes and Terms
    notes: {
      type: String,
      trim: true,
      maxlength: 3000,
      default: "",
    },

    termsAndConditions: {
      type: String,
      trim: true,
      maxlength: 3000,
      default: "",
    },

    // Business Signature
    signature: {
      type: String,
      default: "",
      select: false,
    },

    // Recurring Invoice Relationship
    recurringInvoiceId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },

    // Invoice Activity Dates
    issuedAt: { type: Date, default: null },

    sentAt: { type: Date, default: null },

    cancelledAt: { type: Date, default: null },

    cancellationReason: {
      type: String,
      trim: true,
      default: "",
    },
  },
  {
    timestamps: true,
    optimisticConcurrency: true,
  },
);

// Database Indexes
// Improve invoice searching and filtering.
invoiceSchema.index({ userId: 1, createdAt: -1 });

invoiceSchema.index({
  userId: 1,
  status: 1,
  createdAt: -1,
});

invoiceSchema.index({
  userId: 1,
  "clientInfo.clientId": 1,
});

invoiceSchema.index({ userId: 1, dueDate: 1 });

// Prevent duplicate annual invoice sequences.
invoiceSchema.index(
  { invoiceYear: 1, invoiceSequence: 1 },
  { unique: true },
);

// Create and Export Invoice Model
const Invoice = mongoose.model("invoices", invoiceSchema);

module.exports = Invoice;