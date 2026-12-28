// Imports
const express = require("express");
const { rateLimit } = require("express-rate-limit");
const verifyToken = require("../middleware/verifyToken");

const route = express.Router();

// Invoice Sharing Request Limit
const shareLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    status: false,
    message: "Too many requests. Please try again later",
  },
});

// Invoice Sharing Controllers
const {
  handleInvoiceShareEmail,
  handleInvoiceShareWhatsApp,
} = require("../controllers/invoiceShare");

// Invoice PDF Controller
const { handleInvoicePdfDownload } = require("../controllers/invoicePdf");

// Invoice Preferences Controllers
const {
  handleInvoiceOptions,
  handleInvoicePreferencesGet,
  handleInvoiceSetup,
  handleInvoicePreferencesUpdate,
} = require("../controllers/invoicePreferences");

// Invoice Controllers
const {
  handleInvoiceInsert,
  handleInvoiceGetAll,
  handleInvoiceGet,
  handleInvoiceUpdate,
  handleInvoiceStatusUpdate,
  handleInvoiceDelete,
} = require("../controllers/Invoice");

// Invoice Payment Controllers
const {
  handlePaymentInsert,
  handlePaymentGetAll,
  handlePaymentVoid,
} = require("../controllers/invoicePayment");

// GET - Invoice Options
route.get("/options", verifyToken, handleInvoiceOptions);

// GET - Invoice Preferences
route.get("/preferences", verifyToken, handleInvoicePreferencesGet);

// POST - Complete Invoice Setup
route.post("/setup", verifyToken, handleInvoiceSetup);

// PUT - Update Invoice Preferences
route.put("/preferences", verifyToken, handleInvoicePreferencesUpdate);

// POST - Create Invoice
route.post("/", verifyToken, handleInvoiceInsert);

// GET - All Invoices
route.get("/", verifyToken, handleInvoiceGetAll);

// GET - Single Invoice
route.get("/:id", verifyToken, handleInvoiceGet);

// PUT - Update Invoice
route.put("/:id", verifyToken, handleInvoiceUpdate);

// PATCH - Update Invoice Status
route.patch("/:id/status", verifyToken, handleInvoiceStatusUpdate);

// DELETE - Draft Invoice
route.delete("/:id", verifyToken, handleInvoiceDelete);

// GET - Download Invoice PDF
route.get("/:id/pdf", verifyToken, handleInvoicePdfDownload);

// POST - Share Invoice by Email
route.post("/:id/share/email", verifyToken, shareLimiter, handleInvoiceShareEmail);

// POST - Share Invoice by WhatsApp
route.post("/:id/share/whatsapp", verifyToken, shareLimiter, handleInvoiceShareWhatsApp);

// POST - Record Invoice Payment
route.post("/:id/payments", verifyToken, handlePaymentInsert);

// GET - Invoice Payment History
route.get("/:id/payments", verifyToken, handlePaymentGetAll);

// PATCH - Reverse Invoice Payment
route.patch("/:id/payments/:paymentId/void", verifyToken, handlePaymentVoid);

// Export Routes
module.exports = route;