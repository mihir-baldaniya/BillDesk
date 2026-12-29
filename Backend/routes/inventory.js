const express = require("express");
const route = express.Router();
const verifyToken = require("../middleware/verifyToken");

const {
  handleInventoryGetAll,
  handleStockHistory,
  handleStockIn,
  handleStockOut,
} = require("../controllers/inventory");

// GET - Inventory List, Summary, Search and Filters
route.get("/", verifyToken, handleInventoryGetAll);

// GET - Product Stock Movement History
route.get("/:id/history", verifyToken, handleStockHistory);

// POST - Add Stock to Product
route.post("/:id/stock-in", verifyToken, handleStockIn);

// POST - Remove Stock from Product
route.post("/:id/stock-out", verifyToken, handleStockOut);

module.exports = route;
