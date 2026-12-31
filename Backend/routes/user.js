// Imports
const express = require("express");
const route = express.Router();

// Authentication Middleware
const verifyToken = require("../middleware/verifyToken");
const verifyFirebaseToken = require("../middleware/verifyFirebaseToken");
const authLimiter = require("../middleware/authLimiter");

const {
  authenticatedLimiter,
  sensitiveLimiter,
} = require("../middleware/apiLimiter");

// User Controllers
const {
  handleRegister,
  handleLogin,
  handleGoogleLogin,
  handleLinkGoogle,
  handleSetPassword,
  handleChangePassword,
  handleMyProfile,
  handleUserUpdate,
  handleUserDelete,
} = require("../controllers/user");

// POST - Register User
route.post("/register", authLimiter, handleRegister);

// POST - Login User
route.post("/login", authLimiter, handleLogin);

// POST - Google Register and Login
route.post("/google", authLimiter, verifyFirebaseToken, handleGoogleLogin);

// Protected User Routes
route.use(verifyToken, authenticatedLimiter);

// POST - Link Google Account
route.post("/link-google", sensitiveLimiter, handleLinkGoogle);

// POST - Set Password
route.post("/set-password", sensitiveLimiter, handleSetPassword);

// PATCH - Change Password
route.patch("/change-password", sensitiveLimiter, handleChangePassword);

// POST - Get My Profile
route.post("/myprofile", handleMyProfile);

// PUT - Update User Profile
route.put("/:id", handleUserUpdate);

// DELETE - Deactivate User Account
route.delete("/:id", sensitiveLimiter, handleUserDelete);

// Export Routes
module.exports = route;
