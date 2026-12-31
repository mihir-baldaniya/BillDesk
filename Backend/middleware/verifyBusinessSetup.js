// Imports
const Details = require("../models/Details");

// Verify Business Setup
async function verifyBusinessSetup(req, resp, next) {
  resp.set("Cache-Control", "no-store");

  try {
    const userId = req.user?.id;

    if (!userId) {
      return resp.status(401).json({
        status: false,
        message: "Authentication required",
      });
    }

    // Find User's Business Profile
    const details = await Details.findOne({ userId })
      .select(
        "businessName setupStatus schemaVersion termsAccepted",
      )
      .lean();

    if (!details) {
      return resp.status(404).json({
        status: false,
        message: "Please complete your business profile first",
      });
    }

    // Verify Legacy Business Profile
    const isLegacyProfile =
      details.setupStatus == null &&
      details.schemaVersion == null;

    if (isLegacyProfile) {
      if (
        !details.businessName?.trim() ||
        details.termsAccepted !== true
      ) {
        return resp.status(409).json({
          status: false,
          message: "Please complete your business profile first",
        });
      }

      return next();
    }

    // Verify New Business Setup
    if (
      details.setupStatus !== "completed" ||
      !details.businessName?.trim() ||
      details.termsAccepted !== true
    ) {
      return resp.status(409).json({
        status: false,
        message: "Please complete your business setup first",
      });
    }
  } catch (error) {
    return resp.status(500).json({
      status: false,
      message: "Unable to verify business setup",
    });
  }

  next();
}

// Export Middleware
module.exports = verifyBusinessSetup;