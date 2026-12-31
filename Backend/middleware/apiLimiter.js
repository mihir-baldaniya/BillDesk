// Imports
const { rateLimit, ipKeyGenerator } = require("express-rate-limit");

// Rate Limit Configuration
const commonOptions = {
  standardHeaders: "draft-8",
  legacyHeaders: false,
  statusCode: 429,
};

// Generate Authenticated User Key
function getUserKey(req) {
  return req.user?.id
    ? `user:${req.user.id}`
    : `ip:${ipKeyGenerator(req.ip)}`;
}

// Global API Rate Limiter
const apiLimiter = rateLimit({
  ...commonOptions,
  identifier: "global-api",
  windowMs: 60 * 1000,
  limit: 300,
  message: {
    status: false,
    message: "Too many requests. Please try again in 1 minute.",
  },
});

// Authenticated User Rate Limiter
const authenticatedLimiter = rateLimit({
  ...commonOptions,
  identifier: "authenticated-api",
  windowMs: 60 * 1000,
  limit: 120,
  keyGenerator: getUserKey,
  message: {
    status: false,
    message: "Request limit exceeded. Please try again in 1 minute.",
  },
});

// Sensitive Operations Rate Limiter
const sensitiveLimiter = rateLimit({
  ...commonOptions,
  identifier: "sensitive-operations",
  windowMs: 15 * 60 * 1000,
  limit: 10,
  keyGenerator: getUserKey,
  message: {
    status: false,
    message: "Too many attempts. Please try again in 15 minutes.",
  },
});

// Image Upload Rate Limiter
const imageUploadLimiter = rateLimit({
  ...commonOptions,
  identifier: "business-image-upload",
  windowMs: 60 * 1000,
  limit: 6,
  keyGenerator: getUserKey,
  skip: (req) => !req.is("multipart/form-data"),
  message: {
    status: false,
    message: "Upload limit exceeded. Please try again in 1 minute.",
  },
});

// Export Rate Limiters
module.exports = {
  apiLimiter,
  authenticatedLimiter,
  sensitiveLimiter,
  imageUploadLimiter,
};