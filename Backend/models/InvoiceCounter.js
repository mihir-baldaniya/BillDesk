// Imports
const mongoose = require("mongoose");

// Invoice Counter Schema
// Stores a separate invoice sequence for each year.
const invoiceCounterSchema = new mongoose.Schema(
  {
    // Invoice Year
    // Using the year as _id prevents duplicate annual counters.
    _id: {
      type: Number,
      required: true,
      min: 1000,
      max: 9999,
      validate: Number.isInteger,
    },

    // Current Invoice Sequence
    sequence: {
      type: Number,
      default: 0,
      min: 0,
      validate: Number.isSafeInteger,
    },
  },
  {
    timestamps: true,
  },
);

// Create and Export Invoice Counter Model
const InvoiceCounter = mongoose.model(
  "invoicecounters",
  invoiceCounterSchema,
);

module.exports = InvoiceCounter;