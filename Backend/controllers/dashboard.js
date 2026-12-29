const mongoose = require("mongoose");
const Invoice = require("../models/Invoice");
const Client = require("../models/Client");
const Item = require("../models/Item");
// Utilities
const { getDashboardDateRange } = require("../utils/dashboardDateRange");

// Active Invoice Statuses
const activeStatuses = ["issued", "sent"];

// GET - Dashboard Information
async function handleDashboardGet(req, resp) {
  resp.set("Cache-Control", "no-store");

  try {
    const userId = req.user.id;
    const ownerId = new mongoose.Types.ObjectId(userId);

    // Validate Date Range
    const dateRange = getDashboardDateRange(req.query);

    if (!dateRange) {
      return resp.status(400).json({
        status: false,
        message: "Please provide a valid date range",
      });
    }

    const { from, to, startDate, endDate } = dateRange;

    // Current Date
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    // Invoice Date Filter
    const invoiceFilter = {
      userId,
      invoiceDate: {
        $gte: startDate,
        $lt: endDate,
      },
    };

    // Active Invoice Filter
    const activeInvoiceFilter = {
      ...invoiceFilter,
      status: { $in: activeStatuses },
    };

    // Client Statistics
    const totalClients = await Client.countDocuments({
      userId,
    });

    // Item Statistics
    const totalItems = await Item.countDocuments({
      userId,
    });

    const activeItems = await Item.countDocuments({
      userId,
      isActive: true,
    });

    const inactiveItems = await Item.countDocuments({
      userId,
      isActive: false,
    });

    // Invoice Statistics
    const totalInvoices = await Invoice.countDocuments(
      invoiceFilter,
    );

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

    // Invoice and Payment Amounts by Currency
    const invoiceAmounts = await Invoice.aggregate([
      {
        $match: {
          ...activeInvoiceFilter,
          userId: ownerId,
        },
      },
      {
        $group: {
          _id: "$currency",

          totalAmount: {
            $sum: "$totals.totalAmount",
          },

          receivedAmount: {
            $sum: "$paidAmount",
          },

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

    // Format Invoice Amounts
    const amounts = invoiceAmounts.map((item) => ({
      currency: item._id,
      totalAmount: item.totalAmount,
      receivedAmount: item.receivedAmount,
      outstandingAmount: item.outstandingAmount,
    }));

    // Monthly Sales Statistics
    const salesResult = await Invoice.aggregate([
      {
        $match: {
          ...activeInvoiceFilter,
          userId: ownerId,
        },
      },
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

          totalAmount: {
            $sum: "$totals.totalAmount",
          },

          invoiceCount: {
            $sum: 1,
          },
        },
      },
      {
        $sort: {
          "_id.month": 1,
          "_id.currency": 1,
        },
      },
    ]);

    // Format Monthly Sales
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
      {
        $unwind: "$payments",
      },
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

          receivedAmount: {
            $sum: "$payments.amount",
          },

          paymentCount: {
            $sum: 1,
          },
        },
      },
      {
        $sort: {
          "_id.month": 1,
          "_id.currency": 1,
        },
      },
    ]);

    // Format Monthly Payments
    const monthlyPayments = paymentResult.map((item) => ({
      month: item._id.month,
      currency: item._id.currency,
      receivedAmount: item.receivedAmount,
      paymentCount: item.paymentCount,
    }));

    // Recent Invoices
    const recentInvoices = await Invoice.find(invoiceFilter)
      .select(
        "invoiceNumber invoiceDate dueDate clientInfo.name status paymentStatus paidAmount currency totals.totalAmount",
      )
      .sort({ createdAt: -1 })
      .limit(5)
      .lean();

    // Return Dashboard Information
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
        },
        monthlySales,
        monthlyPayments,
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

// Export Controller
module.exports = {
  handleDashboardGet,
};