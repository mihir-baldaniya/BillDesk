// Imports
const express = require("express");
const { rateLimit } = require("express-rate-limit");

const route = express.Router();

// Authentication Middleware
const verifyToken = require("../middleware/verifyToken");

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

// Invoice PDF Controller
const {
  handleInvoicePdfDownload,
} = require("../controllers/invoicePdf");

// Invoice Sharing Controller
const {
  handleInvoiceShareEmail,
} = require("../controllers/invoiceShare");

// Invoice Payment Controllers
const { handlePaymentInsert, handlePaymentGetAll, handlePaymentVoid, } = require("../controllers/invoicePayment");

// Email Sharing Request Limit
const shareLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    status: false,
    message: "Too many sharing requests. Please try again later",
  },
});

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
route.post("/:id/share/email", verifyToken, shareLimiter, handleInvoiceShareEmail,);

// POST - Record Invoice Payment
route.post("/:id/payments", verifyToken, handlePaymentInsert);

// GET - Invoice Payment History
route.get("/:id/payments", verifyToken, handlePaymentGetAll);

// PATCH - Reverse Invoice Payment
route.patch(
  "/:id/payments/:paymentId/void",
  verifyToken,
  handlePaymentVoid,
);

// Export Routes
module.exports = route;