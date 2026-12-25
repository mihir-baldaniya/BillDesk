const mongoose = require("mongoose");
const Expense = require("../models/Expense");
const Details = require("../models/Details");

// Convert Date to UTC
function parseDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }

  const date = new Date(value);

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    return null;
  }

  return date;
}

// Validate and Prepare Expense Data
function prepareExpenseData(body, currency) {
  const {
    title,
    amount,
    expenseDate,
    category,
    paymentMethod,
    note = "",
  } = body;

  if (typeof title !== "string" || !title.trim()) {
    return { error: "Expense title is required" };
  }

  // Get Currency Decimal Places
  const decimalPlaces = new Intl.NumberFormat("en", {
    style: "currency",
    currency,
  }).resolvedOptions().maximumFractionDigits;

  // Convert Amount into Minor Currency Units
  const amountText = String(amount ?? "");

  if (!/^\d+(\.\d+)?$/.test(amountText)) {
    return { error: "Invalid expense amount" };
  }

  const [whole, fraction = ""] = amountText.split(".");

  if (fraction.length > decimalPlaces) {
    return { error: "Invalid amount decimal places" };
  }

  const expenseAmount = Number(whole + fraction.padEnd(decimalPlaces, "0"));

  if (!Number.isSafeInteger(expenseAmount) || expenseAmount <= 0) {
    return { error: "Amount must be greater than zero" };
  }

  const date = parseDate(expenseDate);

  if (!date) {
    return { error: "Invalid expense date" };
  }

  if (!category || !paymentMethod) {
    return { error: "Category and payment method are required" };
  }

  if (typeof note !== "string") {
    return { error: "Invalid expense note" };
  }

  return {
    data: {
      title: title.trim(),
      amount: expenseAmount,
      expenseDate: date,
      category,
      paymentMethod,
      note: note.trim(),
    },
  };
}

// Common Error Response
function handleError(resp, error, message) {
  if (error.name === "ValidationError") {
    return resp.status(400).json({
      status: false,
      message: "Invalid expense information",
    });
  }

  if (error.name === "CastError") {
    return resp.status(400).json({
      status: false,
      message: "Invalid expense information or ID",
    });
  }

  console.error(message, error.name);

  return resp.status(500).json({
    status: false,
    message,
  });
}

// GET - Expenses, Summary, Search and Pagination
async function handleExpenseGetAll(req, resp) {
  try {
    const userId = new mongoose.Types.ObjectId(req.user.id);

    const {
      search = "",
      category = "",
      startDate = "",
      endDate = "",
    } = req.query;

    let page = Number(req.query.page) || 1;
    let limit = Number(req.query.limit) || 10;

    page = Number.isSafeInteger(page) && page > 0 ? page : 1;
    limit = [5, 10, 15].includes(limit) ? limit : 10;

    // Find Only Logged-in User Expenses
    const filter = { userId };

    // Search by Expense Title or Note
    if (typeof search !== "string" || search.length > 100) {
      return resp.status(400).json({
        status: false,
        message: "Invalid search",
      });
    }

    if (search.trim()) {
      const searchText = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      filter.$or = [
        { title: { $regex: searchText, $options: "i" } },
        { note: { $regex: searchText, $options: "i" } },
      ];
    }

    // Category Filter
    if (category) {
      if (typeof category !== "string") {
        return resp.status(400).json({
          status: false,
          message: "Invalid category",
        });
      }

      filter.category = category;
    }

    // Date Filter
    if (startDate || endDate) {
      const start = startDate ? parseDate(startDate) : null;
      const end = endDate ? parseDate(endDate) : null;

      if (
        (startDate && !start) ||
        (endDate && !end) ||
        (start && end && start > end)
      ) {
        return resp.status(400).json({
          status: false,
          message: "Invalid date range",
        });
      }

      filter.expenseDate = {};

      if (start) {
        filter.expenseDate.$gte = start;
      }

      if (end) {
        filter.expenseDate.$lte = end;
      }
    }

    // Current Month Date Range
    const today = new Date();

    const monthStart = new Date(
      Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1),
    );

    const nextMonth = new Date(
      Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + 1, 1),
    );

    // Calculate Summary by Currency
    const summary = await Expense.aggregate([
      {
        $match: filter,
      },
      {
        $group: {
          _id: "$currency",

          totalExpenses: { $sum: "$amount" },

          totalTransactions: { $sum: 1 },

          monthlyExpenses: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $gte: ["$expenseDate", monthStart] },
                    { $lt: ["$expenseDate", nextMonth] },
                  ],
                },
                "$amount",
                0,
              ],
            },
          },
        },
      },
      {
        $project: {
          _id: 0,
          currency: "$_id",
          totalExpenses: 1,
          monthlyExpenses: 1,
          totalTransactions: 1,
        },
      },
      {
        $sort: { currency: 1 },
      },
    ]);

    // Calculate Pagination
    const totalItems = summary.reduce(
      (total, item) => total + item.totalTransactions,
      0,
    );

    const totalPages = Math.max(1, Math.ceil(totalItems / limit));

    page = Math.min(page, totalPages);

    const skip = (page - 1) * limit;

    // Get Expenses for Current Page
    const result = await Expense.find(filter)
      .sort({ expenseDate: -1, createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit);

    // Get Business Currency
    const business = await Details.findOne({ userId }).select(
      "defaultCurrency -_id",
    );

    resp.set("Cache-Control", "no-store");

    return resp.status(200).json({
      status: true,
      message: result.length ? "Expenses found" : "No expenses found",

      data: result,

      currency: business?.defaultCurrency || "",

      summary,

      pagination: {
        currentPage: page,
        limit,
        totalItems,
        totalPages,
      },
    });
  } catch (error) {
    return handleError(resp, error, "Unable to load expenses");
  }
}

// POST - Add Expense
async function handleExpenseInsert(req, resp) {
  try {
    const userId = req.user.id;

    // Get Business Profile Currency
    const business = await Details.findOne({ userId }).select(
      "defaultCurrency",
    );

    if (!business) {
      return resp.status(404).json({
        status: false,
        message: "Please complete your business profile first",
      });
    }

    // Validate Expense Data
    const { data, error } = prepareExpenseData(
      req.body || {},
      business.defaultCurrency,
    );

    if (error) {
      return resp.status(400).json({
        status: false,
        message: error,
      });
    }

    // Create Expense
    const result = await Expense.create({
      ...data,
      userId,
      currency: business.defaultCurrency,
    });

    return resp.status(201).json({
      status: true,
      message: "Expense added successfully",
      data: result,
    });
  } catch (error) {
    return handleError(resp, error, "Unable to add expense");
  }
}

// PUT - Update Expense
async function handleExpenseUpdate(req, resp) {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    // Find Expense with Owner ID
    const result = await Expense.findOne({
      _id: id,
      userId,
    });

    if (!result) {
      return resp.status(404).json({
        status: false,
        message: "Expense not found",
      });
    }

    // Validate Data with Existing Expense Currency
    const { data, error } = prepareExpenseData(req.body || {}, result.currency);

    if (error) {
      return resp.status(400).json({
        status: false,
        message: error,
      });
    }

    // Update Expense
    result.set(data);

    await result.save();

    return resp.status(200).json({
      status: true,
      message: "Expense updated successfully",
      data: result,
    });
  } catch (error) {
    return handleError(resp, error, "Unable to update expense");
  }
}

// DELETE - Delete Expense
async function handleExpenseDelete(req, resp) {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    // Delete Only Logged-in User Expense
    const result = await Expense.findOneAndDelete({
      _id: id,
      userId,
    });

    if (!result) {
      return resp.status(404).json({
        status: false,
        message: "Expense not found",
      });
    }

    return resp.status(200).json({
      status: true,
      message: "Expense deleted successfully",
    });
  } catch (error) {
    return handleError(resp, error, "Unable to delete expense");
  }
}

module.exports = {
  handleExpenseGetAll,
  handleExpenseInsert,
  handleExpenseUpdate,
  handleExpenseDelete,
};

// Function	Method	Purpose
// handleExpenseGetAll()	GET	Load expenses, search, filters, summary and pagination
// handleExpenseInsert()	POST	Create new expense
// handleExpenseUpdate()	PUT	Update existing expense
// handleExpenseDelete()	DELETE	Delete expense
