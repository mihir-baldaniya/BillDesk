// Imports
const express = require("express");
const route = express.Router();
const verifyToken = require("../middleware/verifyToken");

// Invoice PDF Controller
const {
  handleInvoicePdfDownload,
} = require("../controllers/invoicePdf");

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

// Export Routes
module.exports = route;