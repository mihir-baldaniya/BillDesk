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

// Private Snapshot Field
const privateSnapshotField = {
  type: String,
  default: "",
  select: false,
};

// Business Information Schema
const businessInfoSchema = new mongoose.Schema(
  {
    businessName: {
      type: String,
      required: true,
      trim: true,
    },

    businessLogo: {
      type: String,
      trim: true,
      default: "",
    },

    ownerName: privateSnapshotField,
    phone: privateSnapshotField,
    email: privateSnapshotField,

    phoneCountryCode: {
      type: String,
      default: "",
    },

    website: {
      type: String,
      trim: true,
      default: "",
    },

    // Business Address
    address: privateSnapshotField,
    addressLine2: privateSnapshotField,
    postalCode: privateSnapshotField,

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

    countryCode: {
      type: String,
      uppercase: true,
      default: "",
    },

    // Tax Information
    taxLabel: privateSnapshotField,
    taxNumber: privateSnapshotField,

    taxIdType: {
      type: String,
      default: "",
    },

    taxType: {
      type: String,
      default: "",
    },

    taxRegistrationStatus: {
      type: String,
      default: "",
    },
  },
  {
    _id: false,
  },
);

// Client Information Schema
const clientInfoSchema = new mongoose.Schema(
  {
    clientId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },

    name: {
      type: String,
      trim: true,
      default: "",
    },

    phone: {
      type: String,
      default: "",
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

    state: {
      type: String,
      trim: true,
      default: "",
    },

    taxNumber: {
      type: String,
      default: "",
      select: false,
    },

    isWalkIn: {
      type: Boolean,
      default: false,
    },
  },
  {
    _id: false,
  },
);

// Invoice Item Schema
const invoiceItemSchema = new mongoose.Schema({
  // Product Reference
  itemId: {
    type: mongoose.Schema.Types.ObjectId,
    default: null,
  },

  // Product Information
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
    type: Number,
    required: true,
    min: 0,
    validate: Number.isSafeInteger,
  },

  hsnSacCode: {
    type: String,
    trim: true,
    default: "",
  },

  // Discount and Tax Rates
  // Stored in basis points (18% = 1800).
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
  // Stored in smallest currency unit (₹100 = 10000 paise).
  subtotal: {
    type: Number,
    min: 0,
    default: 0,
    validate: Number.isSafeInteger,
  },

  discountAmount: {
    type: Number,
    min: 0,
    default: 0,
    validate: Number.isSafeInteger,
  },

  taxableAmount: {
    type: Number,
    min: 0,
    default: 0,
    validate: Number.isSafeInteger,
  },

  cgstAmount: {
    type: Number,
    min: 0,
    default: 0,
    validate: Number.isSafeInteger,
  },

  sgstAmount: {
    type: Number,
    min: 0,
    default: 0,
    validate: Number.isSafeInteger,
  },

  igstAmount: {
    type: Number,
    min: 0,
    default: 0,
    validate: Number.isSafeInteger,
  },

  taxAmount: {
    type: Number,
    min: 0,
    default: 0,
    validate: Number.isSafeInteger,
  },

  totalAmount: {
    type: Number,
    min: 0,
    default: 0,
    validate: Number.isSafeInteger,
  },

  // Business-Specific Item Fields
  additionalFields: {
    type: Map,
    of: String,
    default: () => ({}),
  },
});

// Payment Information Schema
const paymentInfoSchema = new mongoose.Schema(
  {
    bankCountryCode: {
      type: String,
      uppercase: true,
      default: "",
    },

    // Bank Account Information
    accountHolderName: privateSnapshotField,
    bankName: privateSnapshotField,
    branchName: privateSnapshotField,
    accountType: privateSnapshotField,
    accountNumber: privateSnapshotField,

    // International Banking Information
    ifscCode: privateSnapshotField,
    swiftCode: privateSnapshotField,
    iban: privateSnapshotField,
    routingNumber: privateSnapshotField,
    sortCode: privateSnapshotField,
    bsbCode: privateSnapshotField,
    institutionNumber: privateSnapshotField,
    transitNumber: privateSnapshotField,

    // Payment Information
    upiId: privateSnapshotField,
    paymentInstructions: privateSnapshotField,

    // Legacy Banking Field
    ifscSwiftCode: privateSnapshotField,
  },
  {
    _id: false,
  },
);

// Invoice Totals Schema
const invoiceTotalsSchema = new mongoose.Schema(
  {
    subtotal: {
      type: Number,
      min: 0,
      default: 0,
      validate: Number.isSafeInteger,
    },

    discountAmount: {
      type: Number,
      min: 0,
      default: 0,
      validate: Number.isSafeInteger,
    },

    taxableAmount: {
      type: Number,
      min: 0,
      default: 0,
      validate: Number.isSafeInteger,
    },

    cgstAmount: {
      type: Number,
      min: 0,
      default: 0,
      validate: Number.isSafeInteger,
    },

    sgstAmount: {
      type: Number,
      min: 0,
      default: 0,
      validate: Number.isSafeInteger,
    },

    igstAmount: {
      type: Number,
      min: 0,
      default: 0,
      validate: Number.isSafeInteger,
    },

    totalTax: {
      type: Number,
      min: 0,
      default: 0,
      validate: Number.isSafeInteger,
    },

    totalAmount: {
      type: Number,
      min: 0,
      default: 0,
      validate: Number.isSafeInteger,
    },
  },
  {
    _id: false,
  },
);

// PDF Information Schema
const pdfInfoSchema = new mongoose.Schema(
  {
    publicId: {
      type: String,
      required: true,
      trim: true,
    },

    fileName: {
      type: String,
      required: true,
      trim: true,
    },

    fileSize: {
      type: Number,
      min: 0,
      default: 0,
      validate: Number.isSafeInteger,
    },

    generatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    _id: false,
  },
);

// Invoice Payment Schema
const invoicePaymentSchema = new mongoose.Schema({
  amount: {
    type: Number,
    required: true,
    min: 1,
    validate: Number.isSafeInteger,
  },

  method: {
    type: String,
    enum: [
      "cash",
      "upi",
      "bank-transfer",
      "card",
      "cheque",
      "other",
    ],
    required: true,
  },

  paymentDate: {
    type: Date,
    default: Date.now,
  },

  reference: {
    type: String,
    default: "",
  },

  notes: {
    type: String,
    default: "",
  },

  recordedAt: {
    type: Date,
    default: Date.now,
  },

  voidedAt: {
    type: Date,
    default: null,
  },
});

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

    // Invoice Template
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
      min: 1,
      default: 1,
      validate: Number.isInteger,
    },

    // Invoice Layout and Paper Size
    documentLayout: {
      type: String,
      enum: ["full", "a4", "mobile", "long"],
    },

    paperSize: {
      type: String,
      enum: ["A4", "58mm", "80mm"],
      default: "A4",
    },

    // Currency and Language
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

    // Business Information
    businessInfo: {
      type: businessInfoSchema,
      required: true,
    },

    // Client Information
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

    // Invoice Totals
    totals: {
      type: invoiceTotalsSchema,
      default: () => ({}),
    },

    // Payment Information
    paymentInfo: {
      type: paymentInfoSchema,
      default: () => ({}),
    },

    // Payment Management
    payments: {
      type: [invoicePaymentSchema],
      default: [],
      select: false,
    },

    paidAmount: {
      type: Number,
      min: 0,
      default: 0,
      validate: Number.isSafeInteger,
    },

    paymentStatus: {
      type: String,
      enum: [
        "unpaid",
        "partially_paid",
        "paid",
      ],
      default: "unpaid",
    },

    // Business-Specific Information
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

    // Private PDF Information
    pdfInfo: {
      type: pdfInfoSchema,
      default: null,
      select: false,
    },

    // Recurring Invoice Reference
    recurringInvoiceId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },

    // Invoice Activity Dates
    issuedAt: {
      type: Date,
      default: null,
    },

    sentAt: {
      type: Date,
      default: null,
    },

    cancelledAt: {
      type: Date,
      default: null,
    },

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

// Optimize Invoice Listing
invoiceSchema.index({
  userId: 1,
  createdAt: -1,
});

// Optimize Status Filtering
invoiceSchema.index({
  userId: 1,
  status: 1,
  createdAt: -1,
});

// Optimize Client Invoice Searching
invoiceSchema.index({
  userId: 1,
  "clientInfo.clientId": 1,
});

// Optimize Due Date Filtering
invoiceSchema.index({
  userId: 1,
  dueDate: 1,
});

// Prevent Duplicate Annual Invoice Sequences
invoiceSchema.index(
  {
    invoiceYear: 1,
    invoiceSequence: 1,
  },
  {
    unique: true,
  },
);

// Export Invoice Model
const Invoice = mongoose.model("invoices", invoiceSchema);

module.exports = Invoice;