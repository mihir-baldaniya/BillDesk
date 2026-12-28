// Imports
const Invoice = require("../models/Invoice");
const { getInvoiceId } = require("../utils/invoiceValidation");

// Invoice Data Service
const {
  privateSelection,
  getInvoiceData,
} = require("../services/invoiceDataService");

// Sharing Services
const { generateSavedInvoicePdf } = require("../services/invoicePdfService");
const { sendInvoiceEmail } = require("../services/invoiceEmailService");
const { sendInvoiceWhatsApp } = require("../services/invoiceWhatsAppService");

// Allowed Invoice Status
const shareableStatuses = ["issued", "sent"];

// Common Invoice Sharing Controller
async function shareInvoice(req, resp, method) {
  resp.set("Cache-Control", "no-store");

  try {
    // Find User Invoice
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
    if (shareableStatuses.includes(result.status) === false) {
      return resp.status(409).json({
        status: false,
        message: "Please issue the invoice before sharing",
      });
    }

    // Prepare Invoice Information
    const invoice = getInvoiceData(result);

    // Validate Customer Email
    if (method === "email") {
      const email = invoice.clientInfo?.email ?? "";

      if (/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(email) === false) {
        return resp.status(400).json({
          status: false,
          message: "Valid customer email is required",
        });
      }
    }

    // Validate Customer Mobile Number
    if (method === "whatsapp") {
      const phone = (invoice.clientInfo?.phone ?? "").replace(/[\s()-]/g, "");

      if (/^\+[1-9]\d{7,14}$/.test(phone) === false) {
        return resp.status(400).json({
          status: false,
          message: "Mobile number must include country code",
        });
      }

      if (phone !== process.env.WHATSAPP_TEST_RECIPIENT) {
        return resp.status(400).json({
          status: false,
          message: "Only the verified test recipient is allowed",
        });
      }
    }

    // Generate Invoice PDF in Memory
    const pdf = await generateSavedInvoicePdf(invoice);

    // Share Invoice by Email
    if (method === "email") {
      const mail = await sendInvoiceEmail(invoice, pdf);

      if (mail.accepted.length === 0) {
        return resp.status(502).json({
          status: false,
          message: "Email was not accepted by the mail server",
        });
      }

      return resp.status(200).json({
        status: true,
        message: "Invoice email accepted for delivery",
      });
    }

    // Share Invoice by WhatsApp
    const whatsapp = await sendInvoiceWhatsApp(invoice, pdf);

    return resp.status(200).json({
      status: true,
      message: "WhatsApp invoice accepted for delivery",
      data: {
        messageId: whatsapp.messages?.[0]?.id,
      },
    });
  } catch (error) {
    if (error.name === "InvoiceInputError") {
      return resp.status(400).json({
        status: false,
        message: error.message,
      });
    }

    console.error("Invoice Share Error:", method, error.name);

    return resp.status(500).json({
      status: false,
      message: `Unable to share invoice by ${method}`,
    });
  }
}

// POST - Share Invoice by Email
function handleInvoiceShareEmail(req, resp) {
  return shareInvoice(req, resp, "email");
}

// POST - Share Invoice by WhatsApp
function handleInvoiceShareWhatsApp(req, resp) {
  return shareInvoice(req, resp, "whatsapp");
}

// Export Controllers
module.exports = {
  handleInvoiceShareEmail,
  handleInvoiceShareWhatsApp,
};