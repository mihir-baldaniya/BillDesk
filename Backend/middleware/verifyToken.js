// Imports
const jwt = require("jsonwebtoken");
const User = require("../models/User");
require("dotenv").config();

// Verify JWT Token
const verifyToken = async (req, resp, next) => {
  const authorization = req.headers.authorization;

  if (!authorization?.startsWith("Bearer ")) {
    return resp.status(401).json({
      status: false,
      message: "Token not found",
    });
  }

  const token = authorization.split(" ")[1];
  let decode;

  // Verify Token
  try {
    decode = jwt.verify(token, process.env.PRIVATE_KEY, {
      algorithms: ["HS256"],
    });
  } catch (error) {
    return resp.status(401).json({
      status: false,
      message: "Invalid or expired token",
    });
  }

  // Verify User Account
  try {
    const user = await User.findById(decode.id).select("isActive");

    if (!user) {
      return resp.status(404).json({
        status: false,
        message: "User not found",
      });
    }

    if (!user.isActive) {
      return resp.status(403).json({
        status: false,
        message: "Your account is deactivated",
      });
    }

    // Store Authenticated User and Continue
    req.user = decode;
    next();
  } catch (error) {
    return resp.status(500).json({
      status: false,
      message: "Unable to verify user account",
    });
  }
};

// Export
module.exports = verifyToken;