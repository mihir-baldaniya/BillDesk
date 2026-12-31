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

// GET - Download Invoice PDF
async function handleInvoicePdfDownload(req, resp) {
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

    // Prepare Invoice and Generate PDF
    const invoice = getInvoiceData(result);
    const pdf = await generateSavedInvoicePdf(invoice);

    // Download Invoice PDF
    resp.attachment(`${invoice.invoiceNumber}.pdf`);
    resp.type("application/pdf");

    return resp.status(200).send(pdf);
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
    console.error("Invoice PDF Error:", error.name);

    return resp.status(500).json({
      status: false,
      message: "Unable to generate invoice PDF",
    });
  }
}

// Export Controller
module.exports = {
  handleInvoicePdfDownload,
};