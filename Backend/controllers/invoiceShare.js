// Imports
const Invoice = require("../models/Invoice");
const { getInvoiceId } = require("../utils/invoiceValidation");

const {
  privateSelection,
  getInvoiceData,
} = require("../services/invoiceDataService");

const {
  generateSavedInvoicePdf,
} = require("../services/invoicePdfService");

const {
  sendInvoiceEmail,
} = require("../services/invoiceEmailService");

// Allowed Invoice Statuses
const shareableStatuses = ["issued", "sent"];

// Validate Customer Email
function isValidCustomerEmail(email) {
  return (
    typeof email === "string" &&
    email.length <= 254 &&
    !/[\u0000-\u001F\u007F]/.test(email) &&
    /^[^\s@<>,;:"\\()]+@[^\s@<>,;:"\\()]+\.[^\s@<>,;:"\\()]+$/.test(email)
  );
}

// POST - Share Invoice by Email
async function handleInvoiceShareEmail(req, resp) {
  resp.set("Cache-Control", "no-store");

  try {
    // Find User-Owned Invoice
    const result = await Invoice.findOne({
      _id: getInvoiceId(req),
      userId: req.user.id,
    })
      .select(privateSelection)
      .lean();

    if (!result) {
      return resp.status(404).json({
        status: false,
        message: "Invoice not found",
      });
    }

    // Validate Invoice Status
    if (!shareableStatuses.includes(result.status)) {
      return resp.status(409).json({
        status: false,
        message: "Please issue the invoice before sharing",
      });
    }

    // Prepare Invoice Information
    const invoice = getInvoiceData(result);

    // Validate Customer Email
    const email = invoice.clientInfo?.email ?? "";

    if (!isValidCustomerEmail(email)) {
      return resp.status(400).json({
        status: false,
        message: "Valid customer email is required",
      });
    }

    // Generate Invoice PDF
    const pdf = await generateSavedInvoicePdf(invoice);

    // Send Invoice Email
    const mail = await sendInvoiceEmail(invoice, pdf);

    // Validate Mail Server Response
    if (
      !Array.isArray(mail?.accepted) ||
      mail.accepted.length === 0
    ) {
      return resp.status(502).json({
        status: false,
        message: "Email was not accepted by the mail server",
      });
    }

    return resp.status(200).json({
      status: true,
      message: "Invoice email accepted for delivery",
    });
  } catch (error) {
    // Handle Invalid Invoice Input
    if (error.name === "InvoiceInputError") {
      return resp.status(400).json({
        status: false,
        message: error.message,
      });
    }

    // Handle PDF Generation Limit
    if (error.name === "InvoicePdfBusyError") {
      resp.set("Retry-After", "10");

      return resp.status(503).json({
        status: false,
        message: "PDF service is busy. Please try again shortly",
      });
    }

    // Handle Server Errors
    console.error("Invoice Email Error:", error.name);

    return resp.status(500).json({
      status: false,
      message: "Unable to share invoice by email",
    });
  }
}

// Export Controller
module.exports = {
  handleInvoiceShareEmail,
};