// Imports
const Invoice = require("../models/Invoice");
const { getInvoiceId } = require("../utils/invoiceValidation");

// Supported Payment Methods
const paymentMethods = [
  "cash",
  "upi",
  "bank-transfer",
  "card",
  "cheque",
  "other",
];

// Find Invoice by Account Owner
async function findInvoice(req) {
  return Invoice.findOne({
    _id: getInvoiceId(req),
    userId: req.user.id,
  }).select("+payments");
}

// Calculate Payment Summary
function updatePaymentSummary(invoice) {
  let paidAmount = 0;

  for (const payment of invoice.payments) {
    if (payment.voidedAt === null) {
      paidAmount += payment.amount;
    }
  }

  invoice.paidAmount = paidAmount;
  invoice.paymentStatus = "unpaid";

  if (paidAmount > 0) {
    invoice.paymentStatus = "partially_paid";
  }

  if (paidAmount === invoice.totals.totalAmount) {
    invoice.paymentStatus = "paid";
  }
}

// Return Payment Information
function getPaymentData(invoice) {
  return {
    invoiceNumber: invoice.invoiceNumber,
    currency: invoice.currency,
    totalAmount: invoice.totals.totalAmount,
    paidAmount: invoice.paidAmount,
    balanceDue: invoice.totals.totalAmount - invoice.paidAmount,
    paymentStatus: invoice.paymentStatus,
    payments: invoice.payments.map((payment) => ({
      _id: payment._id,
      amount: payment.amount,
      method: payment.method,
      paymentDate: payment.paymentDate,
      recordedAt: payment.recordedAt,
      voidedAt: payment.voidedAt,
    })),
  };
}

// Handle Payment Errors
function handlePaymentError(error, resp) {
  if (error.name === "InvoiceInputError") {
    return resp.status(400).json({
      status: false,
      message: error.message,
    });
  }

  if (error.name === "ValidationError") {
    return resp.status(400).json({
      status: false,
      message: "Invalid payment information",
    });
  }

  if (error.name === "VersionError") {
    return resp.status(409).json({
      status: false,
      message: "Invoice has changed. Please refresh and try again",
    });
  }

  console.error("Invoice Payment Error:", error.name);

  return resp.status(500).json({
    status: false,
    message: "Unable to process payment",
  });
}

// POST - Record Invoice Payment
async function handlePaymentInsert(req, resp) {
  try {
    const { amount, method, paymentDate } = req.body ?? {};

    // Validate Payment Amount
    if (Number.isSafeInteger(amount) === false) {
      return resp.status(400).json({
        status: false,
        message: "Invalid payment amount",
      });
    }

    if (amount <= 0) {
      return resp.status(400).json({
        status: false,
        message: "Payment amount must be greater than zero",
      });
    }

    // Validate Payment Method
    if (paymentMethods.includes(method) === false) {
      return resp.status(400).json({
        status: false,
        message: "Invalid payment method",
      });
    }

    // Validate Payment Date
    const date = paymentDate ? new Date(paymentDate) : new Date();

    if (Number.isNaN(date.getTime())) {
      return resp.status(400).json({
        status: false,
        message: "Invalid payment date",
      });
    }

    if (date > new Date()) {
      return resp.status(400).json({
        status: false,
        message: "Payment date cannot be in the future",
      });
    }

    // Find Invoice
    const invoice = await findInvoice(req);

    if (!invoice) {
      return resp.status(404).json({
        status: false,
        message: "Invoice not found",
      });
    }

    // Check Invoice Status
    if (["issued", "sent"].includes(invoice.status) === false) {
      return resp.status(400).json({
        status: false,
        message: "Please issue the invoice before recording payment",
      });
    }

    // Check Outstanding Balance
    updatePaymentSummary(invoice);

    const balanceDue = invoice.totals.totalAmount - invoice.paidAmount;

    if (amount > balanceDue) {
      return resp.status(400).json({
        status: false,
        message: "Payment cannot exceed outstanding balance",
      });
    }

    // Record Payment
    invoice.payments.push({
      amount,
      method,
      paymentDate: date,
    });

    // Update Invoice Payment Status
    updatePaymentSummary(invoice);

    await invoice.save();

    return resp.status(201).json({
      status: true,
      message: "Payment recorded successfully",
      data: getPaymentData(invoice),
    });
  } catch (error) {
    return handlePaymentError(error, resp);
  }
}

// GET - Invoice Payment History
async function handlePaymentGetAll(req, resp) {
  try {
    const invoice = await findInvoice(req);

    if (!invoice) {
      return resp.status(404).json({
        status: false,
        message: "Invoice not found",
      });
    }

    updatePaymentSummary(invoice);

    return resp.status(200).json({
      status: true,
      message: "Payment history fetched successfully",
      data: getPaymentData(invoice),
    });
  } catch (error) {
    return handlePaymentError(error, resp);
  }
}

// PATCH - Reverse Incorrect Payment
async function handlePaymentVoid(req, resp) {
  try {
    const invoice = await findInvoice(req);

    if (!invoice) {
      return resp.status(404).json({
        status: false,
        message: "Invoice not found",
      });
    }

    // Find Payment
    const payment = invoice.payments.find(
      (item) => String(item._id) === req.params.paymentId,
    );

    if (!payment) {
      return resp.status(404).json({
        status: false,
        message: "Payment not found",
      });
    }

    if (payment.voidedAt !== null) {
      return resp.status(409).json({
        status: false,
        message: "Payment already reversed",
      });
    }

    // Reverse Payment
    payment.voidedAt = new Date();

    // Update Payment Summary
    updatePaymentSummary(invoice);

    await invoice.save();

    return resp.status(200).json({
      status: true,
      message: "Payment reversed successfully",
      data: getPaymentData(invoice),
    });
  } catch (error) {
    return handlePaymentError(error, resp);
  }
}

// Export Controllers
module.exports = {
  handlePaymentInsert,
  handlePaymentGetAll,
  handlePaymentVoid,
};