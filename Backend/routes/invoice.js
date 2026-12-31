// Imports
const express = require("express");
const { rateLimit } = require("express-rate-limit");

const route = express.Router();

// Authentication Middleware
const verifyToken = require("../middleware/verifyToken");
const verifyBusinessSetup = require("../middleware/verifyBusinessSetup");

const { authenticatedLimiter } = require("../middleware/apiLimiter");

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
const { handleInvoicePdfDownload } = require("../controllers/invoicePdf");

// Invoice Sharing Controller
const { handleInvoiceShareEmail } = require("../controllers/invoiceShare");

// Invoice Payment Controllers
const {
  handlePaymentInsert,
  handlePaymentGetAll,
  handlePaymentVoid,
} = require("../controllers/invoicePayment");

// Email Sharing Rate Limiter
const shareLimiter = rateLimit({
  identifier: "invoice-sharing",
  windowMs: 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  statusCode: 429,
  message: {
    status: false,
    message: "Too many sharing requests. Please try again later",
  },
});

// Verify Setup Before Issuing Invoice
function verifySetupForInvoiceStatus(req, resp, next) {
  if (["issued", "sent"].includes(req.body?.status)) {
    return verifyBusinessSetup(req, resp, next);
  }

  next();
}

// Protected Invoice Routes
route.use(verifyToken, authenticatedLimiter);

// GET - Invoice Options
route.get("/options", handleInvoiceOptions);

// GET - Invoice Preferences
route.get("/preferences", handleInvoicePreferencesGet);

// POST - Complete Invoice Setup
route.post("/setup", verifyBusinessSetup, handleInvoiceSetup);

// PUT - Update Invoice Preferences
route.put("/preferences", verifyBusinessSetup, handleInvoicePreferencesUpdate);

// POST - Create Invoice
route.post("/", verifyBusinessSetup, handleInvoiceInsert);

// GET - All Invoices
route.get("/", handleInvoiceGetAll);

// GET - Single Invoice
route.get("/:id", handleInvoiceGet);

// PUT - Update Invoice
route.put("/:id", handleInvoiceUpdate);

// PATCH - Update Invoice Status
route.patch(
  "/:id/status",
  verifySetupForInvoiceStatus,
  handleInvoiceStatusUpdate
);

// DELETE - Draft Invoice
route.delete("/:id", handleInvoiceDelete);

// GET - Download Invoice PDF
route.get("/:id/pdf", handleInvoicePdfDownload);

// POST - Share Invoice by Email
route.post("/:id/share/email", shareLimiter, handleInvoiceShareEmail);

// POST - Record Invoice Payment
route.post("/:id/payments", handlePaymentInsert);

// GET - Invoice Payment History
route.get("/:id/payments", handlePaymentGetAll);

// PATCH - Reverse Invoice Payment
route.patch("/:id/payments/:paymentId/void", handlePaymentVoid);

// Export Routes
module.exports = route;
