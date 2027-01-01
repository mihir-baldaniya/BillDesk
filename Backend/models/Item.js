// Imports
const mongoose = require("mongoose");
const { currencies } = require("../constants/invoiceOptions");
// Available Currencies
const currencyCodes = currencies.map((currency) => currency.code);
// Item Schema
const itemSchema = new mongoose.Schema(
  {
    // Account Owner
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "users",
      required: true,
    },
    // Item Information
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
    // Item Price and Currency
    rate: {
      type: Number,
      required: [true, "Item rate is required"],
      min: [0, "Rate cannot be negative"],
      validate: Number.isFinite,
    },
    currency: {
      type: String,
      trim: true,
      uppercase: true,
      enum: currencyCodes,
      default: undefined,
    },
    // Item Unit
    unit: {
      type: String,
      trim: true,
      maxlength: 30,
      default: "pcs",
    },
    // Tax Information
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
    // Item Image
    imagePublicId: {
      type: String,
      default: "",
    },
    // Item Status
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
// Export Item Model
const Item = mongoose.model("items", itemSchema);
module.exports = Item;