const express = require("express");
const { rateLimit } = require("express-rate-limit");

const verifyToken = require("../middleware/verifyToken");
const { handleSupportSend } = require("../controllers/support");

const route = express.Router();

// Limit support requests to 5 per user every 15 minutes
const supportLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,

  // Identify requests by logged-in user ID
  keyGenerator: (req) => String(req.user.id),

  message: {
    status: false,
    message: "Too many support requests. Please try again later.",
  },
});

// Send support email
route.post("/", verifyToken, supportLimiter, handleSupportSend);

module.exports = route;