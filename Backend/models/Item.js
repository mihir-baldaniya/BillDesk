const mongoose = require("mongoose");

// Item Schema
const itemSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "users",
      required: true,
    },

    name: {
      type: String,
      required: [true, "Item name is required"],
      trim: true,
      maxlength: 150,
    },

    description: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },

    itemType: {
      type: String,
      enum: ["product", "service"],
      default: "product",
    },

    rate: {
      type: Number,
      required: [true, "Item rate is required"],
      min: [0, "Rate cannot be negative"],
      validate: Number.isFinite,
    },

    unit: {
      type: String,
      trim: true,
      maxlength: 30,
      default: "pcs",
    },

    taxRate: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },

    hsnSacCode: {
      type: String,
      trim: true,
      maxlength: 20,
      default: "",
    },

    // Inventory Information
    trackStock: {
      type: Boolean,
      default: false,
    },

    stockQuantity: {
      type: Number,
      min: [0, "Stock quantity cannot be negative"],
      validate: Number.isFinite,
      default: 0,
    },

    lowStockThreshold: {
      type: Number,
      min: [0, "Low stock threshold cannot be negative"],
      validate: Number.isFinite,
      default: 5,
    },

    imagePublicId: {
      type: String,
      default: "",
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    collection: "items",
    optimisticConcurrency: true,
  },
);

// Index for Items and Pagination
itemSchema.index({
  userId: 1,
  isActive: 1,
  createdAt: -1,
  _id: -1,
});

// Index for Inventory
itemSchema.index({
  userId: 1,
  trackStock: 1,
  isActive: 1,
});

const Item = mongoose.model("items", itemSchema);

module.exports = Item;