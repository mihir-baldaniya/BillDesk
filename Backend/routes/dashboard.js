const express = require("express");
const route = express.Router();
const verifyToken = require("../middleware/verifyToken");
const { handleDashboardGet } = require("../controllers/dashboard");  // Dashboard Controller
// GET - Dashboard Information
route.get("/", verifyToken, handleDashboardGet);

// Export Routes
module.exports = route;