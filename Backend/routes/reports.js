const express = require("express");
const route = express.Router();
const verifyToken = require("../middleware/verifyToken"); // Authentication Middleware
// Reports Controllers
const {
  handleSalesReport,
  handlePaymentReport,
  handleOutstandingReport,
  handleOverdueReport,
  handleClientReport,
  handleProductReport,
  handleTaxReport,
  handleExpenseReport
} = require("../controllers/reports");

// GET - Sales Report
route.get("/sales", verifyToken, handleSalesReport);

// GET - Payment Report
route.get("/payments", verifyToken, handlePaymentReport);

// GET - Outstanding Report
route.get("/outstanding", verifyToken, handleOutstandingReport);

// GET - Overdue Report
route.get("/overdue", verifyToken, handleOverdueReport);

// GET - Client Report
route.get("/clients", verifyToken, handleClientReport);

// GET - Products Report
route.get("/products", verifyToken, handleProductReport);

// GET - Tax Report
route.get("/tax", verifyToken, handleTaxReport);

route.get("/expenses", verifyToken, handleExpenseReport);


// Export Routes
module.exports = route;
