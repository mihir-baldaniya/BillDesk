const { rateLimit } = require("express-rate-limit");

// Authentication Rate Limiter
const authLimiter = rateLimit({
  identifier: "authentication",
  windowMs: 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  statusCode: 429,

  message: {
    status: false,
    message: "Too many attempts. Please try again in 1 minute.",
  },
});

// Export Middleware
module.exports = authLimiter;