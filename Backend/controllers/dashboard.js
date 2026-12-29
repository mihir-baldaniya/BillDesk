const mongoose = require("mongoose");
const Invoice = require("../models/Invoice");
const Client = require("../models/Client");
const Item = require("../models/Item");
const Expense = require("../models/Expense");

const { getDashboardDateRange } = require("../utils/dashboardDateRange");

const activeStatuses = ["issued", "sent"];

// Calculate Currency-wise Cash Flow
function getCashFlow(amounts, monthlyPayments, monthlyExpenses) {
  const currencies = [
    ...new Set([
      ...amounts.map((item) => item.currency),
      ...monthlyPayments.map((item) => item.currency),
      ...monthlyExpenses.map((item) => item.currency),
    ]),
  ];

  return currencies.map((currency) => {
    const receivedAmount = monthlyPayments
      .filter((item) => item.currency === currency)
      .reduce((total, item) => total + item.receivedAmount, 0);

    const totalExpenses = monthlyExpenses
      .filter((item) => item.currency === currency)
      .reduce((total, item) => total + item.totalExpenses, 0);

    return {
      currency,
      receivedAmount,
      totalExpenses,
      netCashFlow: receivedAmount - totalExpenses,   // Ye function currency-wise received payments aur expenses calculate karta hai.

    };
  });
}

// GET - Dashboard Information
async function handleDashboardGet(req, resp) {
  resp.set("Cache-Control", "no-store");

  try {
    const userId = req.user?.id;

    if (!mongoose.isObjectIdOrHexString(userId)) {
      return resp.status(401).json({
        status: false,
        message: "Invalid user account",
      });
    }

    const ownerId = new mongoose.Types.ObjectId(userId);

    const dateRange = getDashboardDateRange(req.query);

    if (!dateRange) {
      return resp.status(400).json({
        status: false,
        message: "Please provide a valid date range",
      });
    }

    const { from, to, startDate, endDate } = dateRange;

    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    // Invoice Filters
    const invoiceFilter = {
      userId: ownerId,
      invoiceDate: {
        $gte: startDate,
        $lt: endDate,
      },
    };

    const activeInvoiceFilter = {
      ...invoiceFilter,
      status: { $in: activeStatuses },
    };

    // Client Statistics
    const totalClients = await Client.countDocuments({
      userId: ownerId,
    });

    // Item Statistics
    const totalItems = await Item.countDocuments({
      userId: ownerId,
    });

    const activeItems = await Item.countDocuments({
      userId: ownerId,
      isActive: true,
    });

    const inactiveItems = await Item.countDocuments({
      userId: ownerId,
      isActive: false,
    });

    // Invoice Statistics
    const totalInvoices = await Invoice.countDocuments(invoiceFilter);

    const draftInvoices = await Invoice.countDocuments({
      ...invoiceFilter,
      status: "draft",
    });

    const issuedInvoices = await Invoice.countDocuments({
      ...invoiceFilter,
      status: "issued",
    });

    const sentInvoices = await Invoice.countDocuments({
      ...invoiceFilter,
      status: "sent",
    });

    const cancelledInvoices = await Invoice.countDocuments({
      ...invoiceFilter,
      status: "cancelled",
    });

    // Payment Statistics
    const paidInvoices = await Invoice.countDocuments({
      ...activeInvoiceFilter,
      paymentStatus: "paid",
    });

    const partiallyPaidInvoices = await Invoice.countDocuments({
      ...activeInvoiceFilter,
      paymentStatus: "partially_paid",
    });

    const unpaidInvoices = await Invoice.countDocuments({
      ...activeInvoiceFilter,
      paymentStatus: "unpaid",
    });

    // Overdue Invoices
    const overdueInvoices = await Invoice.countDocuments({
      ...activeInvoiceFilter,
      paymentStatus: {
        $in: ["unpaid", "partially_paid"],
      },
      dueDate: {
        $ne: null,
        $lt: today,
      },
    });

    // Invoice Amounts by Currency
    const invoiceAmounts = await Invoice.aggregate([
      { $match: activeInvoiceFilter },
      {
        $group: {
          _id: "$currency",
          totalAmount: { $sum: "$totals.totalAmount" },
          receivedAmount: { $sum: "$paidAmount" },
          outstandingAmount: {
            $sum: {
              $max: [
                0,
                {
                  $subtract: [
                    "$totals.totalAmount",
                    { $ifNull: ["$paidAmount", 0] },
                  ],
                },
              ],
            },
          },
        },
      },
    ]);

    const amounts = invoiceAmounts.map((item) => ({
      currency: item._id,
      totalAmount: item.totalAmount,
      receivedAmount: item.receivedAmount,
      outstandingAmount: item.outstandingAmount,
    }));

    // Monthly Sales
    const salesResult = await Invoice.aggregate([
      { $match: activeInvoiceFilter },
      {
        $group: {
          _id: {
            month: {
              $dateToString: {
                format: "%Y-%m",
                date: "$invoiceDate",
                timezone: "UTC",
              },
            },
            currency: "$currency",
          },
          totalAmount: { $sum: "$totals.totalAmount" },
          invoiceCount: { $sum: 1 },
        },
      },
      {
        $sort: {
          "_id.month": 1,
          "_id.currency": 1,
        },
      },
    ]);

    const monthlySales = salesResult.map((item) => ({
      month: item._id.month,
      currency: item._id.currency,
      totalAmount: item.totalAmount,
      invoiceCount: item.invoiceCount,
    }));

    // Monthly Received Payments
    const paymentResult = await Invoice.aggregate([
      {
        $match: {
          userId: ownerId,
          status: { $in: activeStatuses },
        },
      },
      { $unwind: "$payments" },
      {
        $match: {
          "payments.voidedAt": null,
          "payments.paymentDate": {
            $gte: startDate,
            $lt: endDate,
          },
        },
      },
      {
        $group: {
          _id: {
            month: {
              $dateToString: {
                format: "%Y-%m",
                date: "$payments.paymentDate",
                timezone: "UTC",
              },
            },
            currency: "$currency",
          },
          receivedAmount: { $sum: "$payments.amount" },
          paymentCount: { $sum: 1 },
        },
      },
      {
        $sort: {
          "_id.month": 1,
          "_id.currency": 1,
        },
      },
    ]);

    const monthlyPayments = paymentResult.map((item) => ({
      month: item._id.month,
      currency: item._id.currency,
      receivedAmount: item.receivedAmount,
      paymentCount: item.paymentCount,
    }));

    // Monthly Expenses
    const expenseResult = await Expense.aggregate([
      {
        $match: {
          userId: ownerId,
          expenseDate: {
            $gte: startDate,
            $lt: endDate,
          },
        },
      },
      {
        $group: {
          _id: {
            month: {
              $dateToString: {
                format: "%Y-%m",
                date: "$expenseDate",
                timezone: "UTC",
              },
            },
            currency: "$currency",
          },
          totalExpenses: { $sum: "$amount" },
          expenseCount: { $sum: 1 },
        },
      },
      {
        $sort: {
          "_id.month": 1,
          "_id.currency": 1,
        },
      },
    ]);

    const monthlyExpenses = expenseResult.map((item) => ({
      month: item._id.month,
      currency: item._id.currency,
      totalExpenses: item.totalExpenses,
      expenseCount: item.expenseCount,
    }));

    // Cash Flow Summary
    const cashFlow = getCashFlow(
      amounts,
      monthlyPayments,
      monthlyExpenses,
    );

    // Recent Invoices
    const recentInvoices = await Invoice.find(invoiceFilter)
      .select(
        "invoiceNumber invoiceDate dueDate clientInfo.name status paymentStatus paidAmount currency totals.totalAmount",
      )
      .sort({ createdAt: -1, _id: -1 })
      .limit(5)
      .lean();

    return resp.status(200).json({
      status: true,
      message: "Dashboard information fetched successfully",
      data: {
        dateRange: {
          from,
          to,
        },
        summary: {
          totalClients,
          totalItems,
          activeItems,
          inactiveItems,
          totalInvoices,
          draftInvoices,
          issuedInvoices,
          sentInvoices,
          cancelledInvoices,
          paidInvoices,
          partiallyPaidInvoices,
          unpaidInvoices,
          overdueInvoices,
          amounts,
          cashFlow,
        },
        monthlySales,
        monthlyPayments,
        monthlyExpenses,
        recentInvoices,
      },
    });
  } catch (error) {
    console.error("Dashboard Error:", error.name);

    return resp.status(500).json({
      status: false,
      message: "Unable to fetch dashboard information",
    });
  }
}

module.exports = {
  handleDashboardGet,
};