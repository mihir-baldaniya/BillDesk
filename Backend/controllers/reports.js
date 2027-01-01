// Imports
const mongoose = require("mongoose");
const Invoice = require("../models/Invoice");
const { getDashboardDateRange } = require("../utils/dashboardDateRange");
const { sendReport } = require("../services/reportExportService");
const Expense = require("../models/Expense");

const reportStatuses = ["issued", "sent"];
const pageLimit = 20;
const exportLimit = 5000;

// Report Validation
function getReportContext(req, resp, includeClient = false) {
  const userId = req.user?.id;

  if (!mongoose.isObjectIdOrHexString(userId)) {
    resp.status(401).json({
      status: false,
      message: "Invalid user account",
    });
    return null;
  }

  const dateRange = getDashboardDateRange(req.query);

  if (!dateRange) {
    resp.status(400).json({
      status: false,
      message: "Please provide a valid date range",
    });
    return null;
  }

  const exportCsv = req.query.format === "csv";
  const limit = exportCsv ? exportLimit : pageLimit;
  const page = exportCsv ? 1 : Number(req.query.page ?? 1);
  const skip = (page - 1) * limit;

  if (!Number.isSafeInteger(page) || page < 1 || !Number.isSafeInteger(skip)) {
    resp.status(400).json({
      status: false,
      message: "Invalid page number",
    });
    return null;
  }

  const { from, to, startDate, endDate } = dateRange;

  const ownerFilter = {
    userId: new mongoose.Types.ObjectId(userId),
    status: { $in: reportStatuses },
  };

  const filter = {
    ...ownerFilter,
    invoiceDate: { $gte: startDate, $lt: endDate },
  };

  const clientId = req.query.clientId;

  if (includeClient && clientId) {
    if (!mongoose.isObjectIdOrHexString(clientId)) {
      resp.status(400).json({
        status: false,
        message: "Invalid client ID",
      });
      return null;
    }

    filter["clientInfo.clientId"] = new mongoose.Types.ObjectId(clientId);
  }

  return {
    ownerFilter,
    filter,
    dateRange: { from, to },
    startDate,
    endDate,
    page,
    skip,
    limit,
    exportCsv,
  };
}

// Pagination
function getPagination(page, total, limit) {
  return {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  };
}

// GET - Sales Report
async function handleSalesReport(req, resp) {
  resp.set("Cache-Control", "no-store");

  try {
    const context = getReportContext(req, resp);
    if (!context) return;

    const { filter, dateRange, page, skip, limit } = context;

    const total = await Invoice.countDocuments(filter);
    const pagination = getPagination(page, total, limit);

    let invoices = [];

    if (page <= pagination.totalPages) {
      invoices = await Invoice.find(filter)
        .select(
          "invoiceNumber invoiceDate clientInfo.name currency totals paidAmount paymentStatus"
        )
        .sort({ invoiceDate: -1, _id: -1 })
        .skip(skip)
        .limit(limit)
        .lean();
    }

    const sales = await Invoice.aggregate([
      { $match: filter },
      {
        $group: {
          _id: "$currency",
          invoiceCount: { $sum: 1 },
          subtotal: { $sum: "$totals.subtotal" },
          discountAmount: { $sum: "$totals.discountAmount" },
          taxableAmount: { $sum: "$totals.taxableAmount" },
          totalTax: { $sum: "$totals.totalTax" },
          totalAmount: { $sum: "$totals.totalAmount" },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const summary = sales.map((item) => ({
      currency: item._id,
      invoiceCount: item.invoiceCount,
      subtotal: item.subtotal,
      discountAmount: item.discountAmount,
      taxableAmount: item.taxableAmount,
      totalTax: item.totalTax,
      totalAmount: item.totalAmount,
    }));

    return await sendReport(resp, context, "Sales", {
      dateRange,
      summary,
      invoices,
      pagination,
    });
  } catch (error) {
    return resp.status(500).json({
      status: false,
      message: "Unable to fetch sales report",
    });
  }
}

// GET - Payment Report
async function handlePaymentReport(req, resp) {
  resp.set("Cache-Control", "no-store");

  try {
    const context = getReportContext(req, resp);
    if (!context) return;

    const { ownerFilter, dateRange, startDate, endDate, page, skip, limit } =
      context;

    const [report] = await Invoice.aggregate([
      { $match: ownerFilter },
      { $unwind: "$payments" },
      {
        $match: {
          "payments.voidedAt": null,
          "payments.paymentDate": { $gte: startDate, $lt: endDate },
        },
      },
      {
        $facet: {
          payments: [
            { $sort: { "payments.paymentDate": -1, "payments._id": -1 } },
            { $skip: skip },
            { $limit: limit },
            {
              $project: {
                _id: 0,
                invoiceId: "$_id",
                paymentId: "$payments._id",
                invoiceNumber: 1,
                clientName: "$clientInfo.name",
                currency: 1,
                amount: "$payments.amount",
                method: "$payments.method",
                paymentDate: "$payments.paymentDate",
                reference: "$payments.reference",
              },
            },
          ],
          summary: [
            {
              $group: {
                _id: "$currency",
                totalAmount: { $sum: "$payments.amount" },
                paymentCount: { $sum: 1 },
              },
            },
          ],
          methods: [
            {
              $group: {
                _id: {
                  currency: "$currency",
                  method: "$payments.method",
                },
                totalAmount: { $sum: "$payments.amount" },
                paymentCount: { $sum: 1 },
              },
            },
          ],
          pagination: [{ $count: "total" }],
        },
      },
    ]);

    const summary = report.summary.map((item) => ({
      currency: item._id,
      totalAmount: item.totalAmount,
      paymentCount: item.paymentCount,
    }));

    const methods = report.methods.map((item) => ({
      currency: item._id.currency,
      method: item._id.method,
      totalAmount: item.totalAmount,
      paymentCount: item.paymentCount,
    }));

    const total = report.pagination[0]?.total ?? 0;

    return await sendReport(resp, context, "Payment", {
      dateRange,
      summary,
      methods,
      payments: report.payments,
      pagination: getPagination(page, total, limit),
    });
  } catch (error) {
    return resp.status(500).json({
      status: false,
      message: "Unable to fetch payment report",
    });
  }
}

// Common Outstanding and Overdue Report
async function getPendingReport(req, resp, reportType) {
  resp.set("Cache-Control", "no-store");

  const isOverdue = reportType === "overdue";
  const reportName = isOverdue ? "Overdue" : "Outstanding";

  try {
    const context = getReportContext(req, resp, true);
    if (!context) return;

    const { filter, dateRange, page, skip, limit } = context;

    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    let sort = { invoiceDate: -1, _id: -1 };

    if (isOverdue) {
      filter.dueDate = { $ne: null, $lt: today };
      sort = { dueDate: 1, _id: 1 };
    }

    const [report] = await Invoice.aggregate([
      { $match: filter },
      {
        $set: {
          outstandingAmount: {
            $subtract: [
              "$totals.totalAmount",
              { $ifNull: ["$paidAmount", 0] },
            ],
          },
        },
      },
      { $match: { outstandingAmount: { $gt: 0 } } },
      {
        $facet: {
          invoices: [
            { $sort: sort },
            { $skip: skip },
            { $limit: limit },
            {
              $project: {
                invoiceNumber: 1,
                invoiceDate: 1,
                dueDate: 1,
                clientName: "$clientInfo.name",
                currency: 1,
                paymentStatus: 1,
                totalAmount: "$totals.totalAmount",
                paidAmount: { $ifNull: ["$paidAmount", 0] },
                outstandingAmount: 1,
              },
            },
          ],
          summary: [
            {
              $group: {
                _id: "$currency",
                invoiceCount: { $sum: 1 },
                totalAmount: { $sum: "$totals.totalAmount" },
                paidAmount: { $sum: "$paidAmount" },
                outstandingAmount: { $sum: "$outstandingAmount" },
              },
            },
          ],
          pagination: [{ $count: "total" }],
        },
      },
    ]);

    const summary = report.summary.map((item) => ({
      currency: item._id,
      invoiceCount: item.invoiceCount,
      totalAmount: item.totalAmount,
      paidAmount: item.paidAmount,
      outstandingAmount: item.outstandingAmount,
    }));

    let invoices = report.invoices;

    if (isOverdue) {
      invoices = invoices.map((invoice) => {
        const dueDate = new Date(invoice.dueDate);
        dueDate.setUTCHours(0, 0, 0, 0);

        const overdueDays = Math.floor((today - dueDate) / 86400000);

        return {
          ...invoice,
          overdueDays,
        };
      });
    }

    const total = report.pagination[0]?.total ?? 0;

    return await sendReport(resp, context, reportName, {
      dateRange,
      summary,
      invoices,
      pagination: getPagination(page, total, limit),
    });
  } catch (error) {
    return resp.status(500).json({
      status: false,
      message: `Unable to fetch ${reportName.toLowerCase()} report`,
    });
  }
}

// GET - Outstanding Report
async function handleOutstandingReport(req, resp) {
  return getPendingReport(req, resp, "outstanding");
}

// GET - Overdue Report
async function handleOverdueReport(req, resp) {
  return getPendingReport(req, resp, "overdue");
}

// GET - Client Report
async function handleClientReport(req, resp) {
  resp.set("Cache-Control", "no-store");

  try {
    const context = getReportContext(req, resp, true);
    if (!context) return;

    const { filter, dateRange, page, skip, limit } = context;

    const [report] = await Invoice.aggregate([
      { $match: filter },
      {
        $set: {
          outstandingAmount: {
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
      { $sort: { invoiceDate: -1, _id: -1 } },
      {
        $group: {
          _id: {
            clientId: { $ifNull: ["$clientInfo.clientId", null] },
            currency: "$currency",
          },
          clientName: { $first: "$clientInfo.name" },
          invoiceCount: { $sum: 1 },
          totalAmount: { $sum: "$totals.totalAmount" },
          paidAmount: { $sum: "$paidAmount" },
          outstandingAmount: { $sum: "$outstandingAmount" },
        },
      },
      {
        $facet: {
          clients: [
            {
              $sort: {
                clientName: 1,
                "_id.currency": 1,
                "_id.clientId": 1,
              },
            },
            { $skip: skip },
            { $limit: limit },
          ],
          summary: [
            {
              $group: {
                _id: "$_id.currency",
                invoiceCount: { $sum: "$invoiceCount" },
                totalAmount: { $sum: "$totalAmount" },
                paidAmount: { $sum: "$paidAmount" },
                outstandingAmount: { $sum: "$outstandingAmount" },
              },
            },
          ],
          pagination: [{ $count: "total" }],
        },
      },
    ]);

    const clients = report.clients.map((item) => ({
      clientId: item._id.clientId,
      clientName: item._id.clientId
        ? item.clientName
        : "Walk-in / Unlinked Clients",
      currency: item._id.currency,
      invoiceCount: item.invoiceCount,
      totalAmount: item.totalAmount,
      paidAmount: item.paidAmount,
      outstandingAmount: item.outstandingAmount,
    }));

    const summary = report.summary.map((item) => ({
      currency: item._id,
      invoiceCount: item.invoiceCount,
      totalAmount: item.totalAmount,
      paidAmount: item.paidAmount,
      outstandingAmount: item.outstandingAmount,
    }));

    const total = report.pagination[0]?.total ?? 0;

    return await sendReport(resp, context, "Client", {
      dateRange,
      summary,
      clients,
      pagination: getPagination(page, total, limit),
    });
  } catch (error) {
    return resp.status(500).json({
      status: false,
      message: "Unable to fetch client report",
    });
  }
}

// GET - Product and Services Report
async function handleProductReport(req, resp) {
  resp.set("Cache-Control", "no-store");

  try {
    const context = getReportContext(req, resp);
    if (!context) return;

    const { filter, dateRange, page, skip, limit } = context;

    const [report] = await Invoice.aggregate([
      { $match: filter },
      { $sort: { invoiceDate: -1, _id: -1 } },
      { $unwind: "$items" },
      {
        $group: {
          _id: {
            itemKey: { $ifNull: ["$items.itemId", "$items.description"] },
            currency: "$currency",
            unit: "$items.unit",
          },
          itemId: { $first: "$items.itemId" },
          itemName: { $first: "$items.description" },
          quantity: { $sum: "$items.quantity" },
          subtotal: { $sum: "$items.subtotal" },
          discountAmount: { $sum: "$items.discountAmount" },
          taxableAmount: { $sum: "$items.taxableAmount" },
          taxAmount: { $sum: "$items.taxAmount" },
          totalAmount: { $sum: "$items.totalAmount" },
        },
      },
      {
        $facet: {
          items: [
            {
              $sort: {
                totalAmount: -1,
                itemName: 1,
                "_id.currency": 1,
                "_id.unit": 1,
                "_id.itemKey": 1,
              },
            },
            { $skip: skip },
            { $limit: limit },
          ],
          summary: [
            {
              $group: {
                _id: "$_id.currency",
                subtotal: { $sum: "$subtotal" },
                discountAmount: { $sum: "$discountAmount" },
                taxableAmount: { $sum: "$taxableAmount" },
                totalTax: { $sum: "$taxAmount" },
                totalAmount: { $sum: "$totalAmount" },
              },
            },
          ],
          pagination: [{ $count: "total" }],
        },
      },
    ]);

    const items = report.items.map((item) => ({
      itemId: item.itemId ?? null,
      itemName: item.itemName,
      currency: item._id.currency,
      unit: item._id.unit,
      quantity: item.quantity,
      subtotal: item.subtotal,
      discountAmount: item.discountAmount,
      taxableAmount: item.taxableAmount,
      taxAmount: item.taxAmount,
      totalAmount: item.totalAmount,
    }));

    const summary = report.summary.map((item) => ({
      currency: item._id,
      subtotal: item.subtotal,
      discountAmount: item.discountAmount,
      taxableAmount: item.taxableAmount,
      totalTax: item.totalTax,
      totalAmount: item.totalAmount,
    }));

    const total = report.pagination[0]?.total ?? 0;

    return await sendReport(resp, context, "Product", {
      dateRange,
      summary,
      items,
      pagination: getPagination(page, total, limit),
    });
  } catch (error) {
    return resp.status(500).json({
      status: false,
      message: "Unable to fetch product report",
    });
  }
}

// GET - Tax Report
async function handleTaxReport(req, resp) {
  resp.set("Cache-Control", "no-store");

  try {
    const context = getReportContext(req, resp);
    if (!context) return;

    const { filter, dateRange, page, skip, limit } = context;

    const [report] = await Invoice.aggregate([
      { $match: filter },
      {
        $facet: {
          invoices: [
            { $sort: { invoiceDate: -1, _id: -1 } },
            { $skip: skip },
            { $limit: limit },
            {
              $project: {
                invoiceNumber: 1,
                invoiceDate: 1,
                clientName: "$clientInfo.name",
                currency: 1,
                taxMode: 1,
                taxableAmount: "$totals.taxableAmount",
                cgstAmount: "$totals.cgstAmount",
                sgstAmount: "$totals.sgstAmount",
                igstAmount: "$totals.igstAmount",
                totalTax: "$totals.totalTax",
                totalAmount: "$totals.totalAmount",
              },
            },
          ],
          summary: [
            {
              $group: {
                _id: "$currency",
                invoiceCount: { $sum: 1 },
                taxableAmount: { $sum: "$totals.taxableAmount" },
                cgstAmount: { $sum: "$totals.cgstAmount" },
                sgstAmount: { $sum: "$totals.sgstAmount" },
                igstAmount: { $sum: "$totals.igstAmount" },
                totalTax: { $sum: "$totals.totalTax" },
                totalAmount: { $sum: "$totals.totalAmount" },
              },
            },
            { $sort: { _id: 1 } },
          ],
          pagination: [{ $count: "total" }],
        },
      },
    ]);

    const summary = report.summary.map((item) => ({
      currency: item._id,
      invoiceCount: item.invoiceCount,
      taxableAmount: item.taxableAmount,
      cgstAmount: item.cgstAmount,
      sgstAmount: item.sgstAmount,
      igstAmount: item.igstAmount,
      totalTax: item.totalTax,
      totalAmount: item.totalAmount,
    }));

    const total = report.pagination[0]?.total ?? 0;

    return await sendReport(resp, context, "Tax", {
      dateRange,
      summary,
      invoices: report.invoices,
      pagination: getPagination(page, total, limit),
    });
  } catch (error) {
    return resp.status(500).json({
      status: false,
      message: "Unable to fetch tax report",
    });
  }
}

// GET - Expense Report
async function handleExpenseReport(req, resp) {
  resp.set("Cache-Control", "no-store");

  try {
    const context = getReportContext(req, resp);
    if (!context) return;

    const {
      ownerFilter,
      dateRange,
      startDate,
      endDate,
      page,
      skip,
      limit,
    } = context;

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

    return await  sendReport(resp, context, "Expense", {
      dateRange,
      summary,
      categories,
      expenses: report.expenses,
      pagination: getPagination(page, total, limit),
    });
  } catch (error) {
    console.error("Expense Report Error:", error.name);
    return resp.status(500).json({
      status: false,
      message: "Unable to fetch expense report",
    });
  }
}
// Export Controllers
module.exports = {
  handleSalesReport,
  handlePaymentReport,
  handleOutstandingReport,
  handleOverdueReport,
  handleClientReport,
  handleProductReport,
  handleTaxReport,
  handleExpenseReport
};


// Report	API endpoint	Purpose
// Sales Report	/reports/sales	Total sales, invoices, discounts aur tax
// Payment Report	/reports/payments	Received payments aur payment methods
// Outstanding Report	/reports/outstanding	Pending customer payments
// Overdue Report	/reports/overdue	Due date cross kar chuke unpaid invoices
// Client Report	/reports/clients	Customer-wise sales aur pending amounts
// Product Report	/reports/products	Product-wise sales aur sold quantity
// Tax Report	/reports/tax	Taxable amount, CGST, SGST aur IGST
// Expense Report	/reports/expenses	Business expenses aur category-wise spending