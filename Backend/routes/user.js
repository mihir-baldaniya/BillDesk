// Imports
const express = require("express");
const route = express.Router();

// Authentication Middleware
const verifyToken = require("../middleware/verifyToken");
const verifyFirebaseToken = require("../middleware/verifyFirebaseToken");
const authLimiter = require("../middleware/authLimiter");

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
route.post(
  "/google",
  authLimiter,
  verifyFirebaseToken,
  handleGoogleLogin,
);
// POST - Link Google Account
route.post("/link-google", verifyToken, handleLinkGoogle);

// POST - Set Password
route.post("/set-password", verifyToken, handleSetPassword);

// PATCH - Change Password
route.patch("/change-password", verifyToken, handleChangePassword);

// POST - Get My Profile
route.post("/myprofile", verifyToken, handleMyProfile);

// PUT - Update User Profile
route.put("/:id", verifyToken, handleUserUpdate);

// DELETE - Deactivate User Account
route.delete("/:id", verifyToken, handleUserDelete);

// Export
module.exports = route;