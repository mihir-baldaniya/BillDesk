// Imports
const express = require("express");

const route = express.Router();

// Authentication and Upload Middleware
const verifyToken = require("../middleware/verifyToken");
const uploadBusinessImages = require("../middleware/upload");

// API Rate Limiters
const {
  authenticatedLimiter,
  imageUploadLimiter,
} = require("../middleware/apiLimiter");

// Business Controllers
const {
  handleInvoiceOptions,
  handleDetailsStatus,
  handleSetupGet,
  handleSetupStep,
  handleSetupSkip,
  handleSetupResume,
  handleSetupComplete,
  handleSetupMigrate,
  handleDetailsInsert,
  handleDetailsGet,
  handleDetailsUpdate,
} = require("../controllers/details");

// Protected Business Routes
route.use(
  verifyToken,
  authenticatedLimiter,
);

// GET - Business Setup Options
route.get(
  "/options",
  handleInvoiceOptions,
);

// GET - Business Setup Status
route.get(
  "/status",
  handleDetailsStatus,
);

// GET - Saved Business Setup
route.get(
  "/setup",
  handleSetupGet,
);

// PUT - Save Business Setup Step
route.put(
  "/setup/step/:step",
  imageUploadLimiter,
  uploadBusinessImages,
  handleSetupStep,
);

// POST - Skip Business Setup
route.post(
  "/setup/skip",
  handleSetupSkip,
);

// POST - Resume Business Setup
route.post(
  "/setup/resume",
  handleSetupResume,
);

// POST - Complete Business Setup
route.post(
  "/setup/complete",
  handleSetupComplete,
);

// POST - Migrate Legacy Business Profile
route.post(
  "/setup/migrate",
  handleSetupMigrate,
);

// POST - Legacy Profile Creation
route.post(
  "/",
  handleDetailsInsert,
);

// GET - Business Profile
route.get(
  "/",
  handleDetailsGet,
);

// PUT - Update Business Profile
route.put(
  "/",
  imageUploadLimiter,
  uploadBusinessImages,
  handleDetailsUpdate,
);

// Export Routes
module.exports = route;