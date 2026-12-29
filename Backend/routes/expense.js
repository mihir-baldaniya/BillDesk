const express = require("express");
const route = express.Router();
const verifyToken = require("../middleware/verifyToken");

// Expense Controllers
const {
  handleExpenseGetAll,
  handleExpenseInsert,
  handleExpenseUpdate,
  handleExpenseDelete,
} = require("../controllers/expense");

// Expense Routes
route.get("/", verifyToken, handleExpenseGetAll);
route.post("/", verifyToken, handleExpenseInsert);
route.put("/:id", verifyToken, handleExpenseUpdate);
route.delete("/:id", verifyToken, handleExpenseDelete);

module.exports = route;