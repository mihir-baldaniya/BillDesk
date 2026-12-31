// Imports
const admin = require("../config/firebaseAdmin");

// Verify Firebase ID Token
async function verifyFirebaseToken(req, resp, next) {
  resp.set("Cache-Control", "no-store");

  const authorization = req.headers.authorization;

  if (typeof authorization !== "string") {
    return resp.status(401).json({
      status: false,
      message: "Firebase token not found",
    });
  }

  // Validate Authorization Header
  const match = authorization.match(/^Bearer ([^\s]+)$/i);

  if (!match) {
    return resp.status(401).json({
      status: false,
      message: "Invalid authorization header",
    });
  }

  const token = match[1];

  try {
    // Verify Token and Revocation Status
    const decoded = await admin.auth().verifyIdToken(
      token,
      true,
    );

    if (
      !decoded ||
      typeof decoded.uid !== "string" ||
      !decoded.uid
    ) {
      return resp.status(401).json({
        status: false,
        message: "Invalid Firebase authentication",
      });
    }

    req.user = decoded;
  } catch (error) {
    const authenticationErrors = [
      "auth/argument-error",
      "auth/invalid-argument",
      "auth/invalid-id-token",
      "auth/id-token-expired",
      "auth/id-token-revoked",
      "auth/user-disabled",
      "auth/user-not-found",
    ];

    if (authenticationErrors.includes(error.code)) {
      return resp.status(401).json({
        status: false,
        message: "Invalid or expired Firebase token",
      });
    }

    return resp.status(503).json({
      status: false,
      message: "Google authentication is temporarily unavailable",
    });
  }

  next();
}

// Export Middleware
module.exports = verifyFirebaseToken; 