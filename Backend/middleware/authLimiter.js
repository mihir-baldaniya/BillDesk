const { rateLimit } = require("express-rate-limit");

// Authentication Rate Limiter
const authLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    status: false,
    message: "Too many attempts. Please try again in 1 minute.",
  },
});

module.exports = authLimiter;