const admin = require("../config/firebaseAdmin");

// Verify Firebase ID Token
const verifyFirebaseToken = async (req, resp, next) => {
  const token = req.headers.authorization?.split(" ")[1];

  if (!token) {
    return resp.status(401).json({
      status: false,
      message: "Firebase token not found",
    });
  } else {
    try {
      const decode = await admin.auth().verifyIdToken(token, true);

      req.user = decode;

      next();
    } catch (error) {
      return resp.status(401).json({
        status: false,
        message: "Invalid or expired Firebase token",
      });
    }
  }
};

module.exports = verifyFirebaseToken;