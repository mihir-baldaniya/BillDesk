// Imports
const express = require("express");
const route = express.Router();

// Authentication Middleware
const verifyToken = require("../middleware/verifyToken");

const {
  authenticatedLimiter,
} = require("../middleware/apiLimiter");

// Currency Controller
const {
  handleExchangeRatesGet,
} = require("../controllers/currency");

// Protected Currency Routes
route.use(verifyToken, authenticatedLimiter);

// GET - Exchange Rates
route.get("/rates", handleExchangeRatesGet);

// Export Routes
module.exports = route;