const mongoose = require("mongoose");
const Expense = require("../models/Expense");
const Details = require("../models/Details");
const { currencies } = require("../constants/invoiceOptions");

const categories = Expense.schema.path("category").enumValues;
const paymentMethods = Expense.schema.path("paymentMethod").enumValues;
const currencyCodes = currencies.map((currency) => currency.code);

// Validate Expense Currency
function validateExpenseCurrency(body, currency) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return {
      status: 400,
      message: "Invalid expense information",
    };
  }
  if (!currencyCodes.includes(currency)) {
    return {
      status: 400,
      message: "Invalid expense currency",
    };
  }
  // Prevent Incorrect Currency Changes
  for (const field of ["expectedCurrency", "currency"]) {
    if (!Object.hasOwn(body, field)) continue;
    if (
      typeof body[field] !== "string" ||
      !currencyCodes.includes(body[field])
    ) {
      return {
        status: 400,
        message: "Invalid expense currency",
      };
    }
    if (body[field] !== currency) {
      return {
        status: 409,
        message:
          "Expense currency does not match. Please refresh and try again",
      };
    }
  }
  return null;
}

// Validate Date
function parseDate(value) {
  if (typeof value !== "string") return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return null;
  if (date.toISOString().slice(0, 10) !== value) return null;

  return date;
}

// Validate Expense Information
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
  if (!currencyCodes.includes(currency)) {
    return { error: "Invalid expense currency" };
  }
  if (typeof amount !== "string" && typeof amount !== "number") {
    return { error: "Invalid expense amount" };
  }
  const amountText = String(amount).trim();
  if (!/^\d+(\.\d+)?$/.test(amountText)) {
    return { error: "Invalid expense amount" };
  }
  // Convert Amount to Minor Currency Units
  const decimalPlaces = new Intl.NumberFormat("en", {
    style: "currency",
    currency,
  }).resolvedOptions().maximumFractionDigits;
  const [whole, fraction = ""] = amountText.split(".");
  if (fraction.length > decimalPlaces) {
    return {
      error: decimalPlaces === 0
        ? `${currency} does not support decimal amounts`
        : `Amount cannot exceed ${decimalPlaces} decimal places`,
    };
  }
  const expenseAmount = Number(
    whole + fraction.padEnd(decimalPlaces, "0"),
  );
  if (!Number.isSafeInteger(expenseAmount) || expenseAmount <= 0) {
    return { error: "Invalid expense amount" };
  }
  // Validate Expense Date
  const date = parseDate(expenseDate);
  if (!date) {
    return { error: "Invalid expense date" };
  }
  if (!categories.includes(category)) {
    return { error: "Invalid expense category" };
  }
  if (!paymentMethods.includes(paymentMethod)) {
    return { error: "Invalid payment method" };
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

// Error Handling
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

// GET - All Expenses
async function handleExpenseGetAll(req, resp) {
  resp.set("Cache-Control", "no-store");

  try {
    const userId = new mongoose.Types.ObjectId(req.user.id);

    const {
      search = "",
      category = "",
      paymentMethod = "",
      startDate = "",
      endDate = "",
    } = req.query;

    let page = Number(req.query.page) || 1;
    let limit = Number(req.query.limit) || 10;

    page = Number.isSafeInteger(page) && page > 0 ? page : 1;
    limit = [5, 10, 15].includes(limit) ? limit : 10;

    const filter = { userId };

    // Search Expenses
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
      if (!categories.includes(category)) {
        return resp.status(400).json({
          status: false,
          message: "Invalid expense category",
        });
      }

      filter.category = category;
    }

    // Payment Method Filter
    if (paymentMethod) {
      if (!paymentMethods.includes(paymentMethod)) {
        return resp.status(400).json({
          status: false,
          message: "Invalid payment method",
        });
      }

      filter.paymentMethod = paymentMethod;
    }

    // Date Range Filter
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
        end.setUTCDate(end.getUTCDate() + 1);
        filter.expenseDate.$lt = end;
      }
    }

    // Current Month
    const today = new Date();
    const year = today.getUTCFullYear();
    const month = today.getUTCMonth();

    const monthStart = new Date(Date.UTC(year, month, 1));
    const nextMonth = new Date(Date.UTC(year, month + 1, 1));

    // Currency-Wise Expense Summary
    const summary = await Expense.aggregate([
      { $match: filter },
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
      { $sort: { currency: 1 } },
    ]);

    // Pagination
    const totalItems = summary.reduce(
      (total, item) => total + item.totalTransactions,
      0
    );

    const totalPages = Math.max(1, Math.ceil(totalItems / limit));

    page = Math.min(page, totalPages);

    const skip = (page - 1) * limit;

    const result = await Expense.find(filter)
      .sort({ expenseDate: -1, createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    const business = await Details.findOne({ userId })
      .select("defaultCurrency -_id")
      .lean();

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
// POST - Add Expense
async function handleExpenseInsert(req, resp) {
  resp.set("Cache-Control", "no-store");
  try {
    const userId = req.user.id;
    // Find Business Currency
    const business = await Details.findOne({ userId })
      .select("defaultCurrency")
      .lean();
    if (!business) {
      return resp.status(404).json({
        status: false,
        message: "Please complete your business profile first",
      });
    }
    // Validate Original Expense Currency
    const currency = business.defaultCurrency;
    const currencyError = validateExpenseCurrency(req.body, currency);
    if (currencyError) {
      return resp.status(currencyError.status).json({
        status: false,
        message: currencyError.message,
      });
    }
    // Validate Expense Information
    const { data, error } = prepareExpenseData(req.body, currency);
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
      currency,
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
  resp.set("Cache-Control", "no-store");
  try {
    // Find Existing Expense
    const result = await Expense.findOne({
      _id: req.params.id,
      userId: req.user.id,
    });
    if (!result) {
      return resp.status(404).json({
        status: false,
        message: "Expense not found",
      });
    }
    // Preserve Original Expense Currency
    const currency = result.currency;
    const currencyError = validateExpenseCurrency(req.body, currency);
    if (currencyError) {
      return resp.status(currencyError.status).json({
        status: false,
        message: currencyError.message,
      });
    }
    // Validate Expense Information
    const { data, error } = prepareExpenseData(req.body, currency);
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

// DELETE - Expense
async function handleExpenseDelete(req, resp) {
  resp.set("Cache-Control", "no-store");

  try {
    const result = await Expense.findOneAndDelete({
      _id: req.params.id,
      userId: req.user.id,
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

// GET - Expense Report
async function handleExpenseReport(req, resp) {
  resp.set("Cache-Control", "no-store");

  try {
    const context = getReportContext(req, resp);
    if (!context) return;

    const { ownerFilter, dateRange, startDate, endDate, page, skip, limit } =
      context;

    const filter = {
      userId: ownerFilter.userId,
      expenseDate: {
        $gte: startDate,
        $lt: endDate,
      },
    };

    const [report] = await Expense.aggregate([
      { $match: filter },
      {
        $facet: {
          expenses: [
            { $sort: { expenseDate: -1, _id: -1 } },
            { $skip: skip },
            { $limit: limit },
            {
              $project: {
                title: 1,
                category: 1,
                currency: 1,
                amount: 1,
                expenseDate: 1,
                paymentMethod: 1,
                note: 1,
              },
            },
          ],
          summary: [
            {
              $group: {
                _id: "$currency",
                totalExpenses: { $sum: "$amount" },
                totalTransactions: { $sum: 1 },
              },
            },
            { $sort: { _id: 1 } },
          ],
          categories: [
            {
              $group: {
                _id: {
                  currency: "$currency",
                  category: "$category",
                },
                totalExpenses: { $sum: "$amount" },
                totalTransactions: { $sum: 1 },
              },
            },
            { $sort: { totalExpenses: -1 } },
          ],
          pagination: [{ $count: "total" }],
        },
      },
    ]);

    const summary = report.summary.map((item) => ({
      currency: item._id,
      totalExpenses: item.totalExpenses,
      totalTransactions: item.totalTransactions,
    }));

    const categories = report.categories.map((item) => ({
      currency: item._id.currency,
      category: item._id.category,
      totalExpenses: item.totalExpenses,
      totalTransactions: item.totalTransactions,
    }));

    const total = report.pagination[0]?.total ?? 0;

    return sendReport(resp, context, "Expense", {
      dateRange,
      summary,
      categories,
      expenses: report.expenses,
      pagination: getPagination(page, total, limit),
    });
  } catch (error) {
    return handleReportError(resp, error, "Expense");
  }
}
module.exports = {
  handleExpenseGetAll,
  handleExpenseInsert,
  handleExpenseUpdate,
  handleExpenseDelete,
  handleExpenseReport,
};
