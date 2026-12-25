const mongoose = require("mongoose");
const {
  currencies,
  languages,
  documentLabels,
  DEFAULT_CURRENCY,
  DEFAULT_LANGUAGE,
  DEFAULT_DOCUMENT_LABEL,
} = require("../constants/invoiceOptions");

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

const Details = mongoose.model("details", detailsSchema);
module.exports = Details;
