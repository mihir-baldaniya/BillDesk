// Imports
const mongoose = require("mongoose");
const { currencies } = require("../constants/invoiceOptions");
// Expense Schema
const expenseSchema = new mongoose.Schema(
  {
    // Expense Owner
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "users",
      required: true,
      immutable: true,
    },
    // Expense Information
    title: {
      type: String,
      required: [true, "Expense title is required"],
      trim: true,
    },
    amount: {
      type: Number,
      required: [true, "Expense amount is required"],
      min: [1, "Amount must be greater than zero"],
      validate: {
        validator: Number.isSafeInteger,
        message: "Invalid expense amount",
      },
    },
    // Original Transaction Currency
    currency: {
      type: String,
      required: [true, "Expense currency is required"],
      uppercase: true,
      trim: true,
      immutable: true,
      enum: {
        values: currencies.map((currency) => currency.code),
        message: "Invalid expense currency",
      },
    },
    expenseDate: {
      type: Date,
      required: [true, "Expense date is required"],
    },
    // Expense Category
    category: {
      type: String,
      required: true,
      enum: [
        "Rent",
        "Utilities",
        "Supplies",
        "Travel",
        "Marketing",
        "Salaries",
        "Software",
        "Equipment",
        "Maintenance",
        "Loan Payments",
        "Transportation",
        "Other",
      ],
    },
    // Payment Information
    paymentMethod: {
      type: String,
      required: true,
      enum: [
        "Cash",
        "UPI",
        "Bank Transfer",
        "Card",
        "Other",
      ],
    },
    note: {
      type: String,
      trim: true,
      default: "",
    },
  },
  {
    timestamps: true,
  },
);
// Index for User Expenses and Date Filtering
expenseSchema.index({
  userId: 1,
  expenseDate: -1,
});
// Export Expense Model
const Expense = mongoose.model("Expense", expenseSchema, "expense");
module.exports = Expense;