// Imports
const jwt = require("jsonwebtoken");
const User = require("../models/User");

require("dotenv").config();

// JWT Configuration
const JWT_SECRET = process.env.PRIVATE_KEY;
const JWT_ISSUER = "billdesk-api";
const JWT_AUDIENCE = "billdesk-client";

// Validate JWT Secret
if (
  !JWT_SECRET ||
  Buffer.byteLength(JWT_SECRET, "utf8") < 32
) {
  throw new Error(
    "PRIVATE_KEY must contain at least 32 bytes",
  );
}

// Verify JWT Token
async function verifyToken(req, resp, next) {
  resp.set("Cache-Control", "no-store");

  const authorization = req.headers.authorization;

  // Validate Authorization Header
  if (typeof authorization !== "string") {
    return resp.status(401).json({
      status: false,
      message: "Token not found",
    });
  }

  const match = authorization.match(
    /^Bearer ([^\s]+)$/i,
  );

  if (!match) {
    return resp.status(401).json({
      status: false,
      message: "Invalid authorization header",
    });
  }

  const token = match[1];

  let decoded;

  // Verify Token Signature and Claims
  try {
    decoded = jwt.verify(token, JWT_SECRET, {
      algorithms: ["HS256"],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    });

    if (
      !decoded ||
      typeof decoded !== "object" ||
      Array.isArray(decoded) ||
      typeof decoded.id !== "string" ||
      !/^[a-fA-F0-9]{24}$/.test(decoded.id) ||
      !Number.isSafeInteger(decoded.exp) ||
      !Number.isSafeInteger(decoded.iat) ||
      decoded.exp <= decoded.iat ||
      !Number.isSafeInteger(decoded.tokenVersion) ||
      decoded.tokenVersion < 0
    ) {
      throw new Error("Invalid token payload");
    }
  } catch (error) {
    return resp.status(401).json({
      status: false,
      message: "Invalid or expired token",
    });
  }

  // Verify User Account
  try {
    const user = await User.findById(decoded.id).select(
      "isActive tokenVersion",
    );

    if (!user) {
      return resp.status(401).json({
        status: false,
        message: "Invalid user authentication",
      });
    }

    if (user.isActive !== true) {
      return resp.status(403).json({
        status: false,
        message: "Your account is deactivated",
      });
    }

    // Verify Token Version
    if (decoded.tokenVersion !== user.tokenVersion) {
      return resp.status(401).json({
        status: false,
        message: "Session expired. Please login again",
      });
    }

    // Store Authenticated User
    req.user = {
      id: user._id.toString(),
      tokenVersion: user.tokenVersion,
    };
  } catch (error) {
    return resp.status(500).json({
      status: false,
      message: "Unable to verify user account",
    });
  }

  next();
}

// Export Middleware
module.exports = verifyToken;