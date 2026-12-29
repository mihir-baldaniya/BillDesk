const mongoose = require("mongoose");

// Stock Movement Schema
const stockMovementSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "users",
      required: true,
    },

    itemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "items",
      required: true,
    },

    itemName: {
      type: String,
      required: true,
      trim: true,
    },

    type: {
      type: String,
      enum: [
        "opening_stock",
        "stock_in",
        "stock_out",
        "invoice_issued",
        "invoice_cancelled",
      ],
      required: true,
    },

    quantity: {
      type: Number,
      required: true,
      validate: {
        validator: (value) => Number.isFinite(value) && value > 0,
        message: "Quantity must be greater than zero",
      },
    },

    previousStock: {
      type: Number,
      required: true,
      min: 0,
      validate: Number.isFinite,
    },

    currentStock: {
      type: Number,
      required: true,
      min: 0,
      validate: Number.isFinite,
    },

    invoiceId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },

    invoiceNumber: {
      type: String,
      default: "",
    },

    note: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
  },
  {
    timestamps: true,
    collection: "stock_movements",
  },
);

// Index for Stock History
stockMovementSchema.index({
  userId: 1,
  itemId: 1,
  createdAt: -1,
});

// Prevent Duplicate Invoice Stock Movements
stockMovementSchema.index(
  {
    userId: 1,
    invoiceId: 1,
    itemId: 1,
    type: 1,
  },
  {
    unique: true,
    partialFilterExpression: {
      invoiceId: { $type: "objectId" },
    },
  },
);

const StockMovement = mongoose.model(
  "stock_movements",
  stockMovementSchema,
);

module.exports = StockMovement;