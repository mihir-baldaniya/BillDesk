// Imports
const mongoose = require("mongoose");
const Invoice = require("../models/Invoice");

// GET - Dashboard Information
async function handleDashboardGet(req, resp) {
  resp.set("Cache-Control", "no-store");

  try {
    const userId = req.user.id;

    // Invoice Counts
    const totalInvoices = await Invoice.countDocuments({
      userId,
    });

    const draftInvoices = await Invoice.countDocuments({
      userId,
      status: "draft",
    });

    const issuedInvoices = await Invoice.countDocuments({
      userId,
      status: "issued",
    });

    const sentInvoices = await Invoice.countDocuments({
      userId,
      status: "sent",
    });

    const cancelledInvoices = await Invoice.countDocuments({
      userId,
      status: "cancelled",
    });

    // Total Invoiced Amount by Currency
    const invoiceAmounts = await Invoice.aggregate([
      {
        $match: {
          userId: new mongoose.Types.ObjectId(userId),
          status: {
            $in: ["issued", "sent"],
          },
        },
      },
      {
        $group: {
          _id: "$currency",
          totalAmount: {
            $sum: "$totals.totalAmount",
          },
        },
      },
    ]);

    // Format Invoice Amounts
    const amounts = invoiceAmounts.map((item) => ({
      currency: item._id,
      totalAmount: item.totalAmount,
    }));

    // Recent Invoices
    const recentInvoices = await Invoice.find({ userId })
      .select(
        "invoiceNumber invoiceDate dueDate clientInfo.name status currency totals.totalAmount",
      )
      .sort({ createdAt: -1 })
      .limit(5)
      .lean();

    // Return Dashboard Information
    return resp.status(200).json({
      status: true,
      message: "Dashboard information fetched successfully",

      data: {
        summary: {
          totalInvoices,
          draftInvoices,
          issuedInvoices,
          sentInvoices,
          cancelledInvoices,
          amounts,
        },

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