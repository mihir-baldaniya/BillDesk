const crypto = require("crypto");
require("dotenv").config();

// Encryption Configuration
const algorithm = "aes-256-gcm";

// Validate Encryption Key
if (!/^[a-fA-F0-9]{64}$/.test(process.env.ENCRYPTION_KEY || "")) {
  throw new Error("Invalid encryption key");
}

const key = Buffer.from(process.env.ENCRYPTION_KEY, "hex");

// Encrypt Private Data
function encryptData(data) {
  if (!data) {
    return "";
  }

  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(algorithm, key, iv);

  let encrypted = cipher.update(data, "utf8", "hex");
  encrypted += cipher.final("hex");

  const authTag = cipher.getAuthTag();

  return `${iv.toString("hex")}:${authTag.toString("hex")}:${encrypted}`;
}

// Decrypt Private Data
function decryptData(data) {
  if (!data) {
    return "";
  }

  const [iv, authTag, encrypted] = data.split(":");

  const decipher = crypto.createDecipheriv(
    algorithm,
    key,
    Buffer.from(iv, "hex"),
    { authTagLength: 16 },
  );

  decipher.setAuthTag(Buffer.from(authTag, "hex"));
  
  let decrypted = decipher.update(encrypted, "hex", "utf8");
  decrypted += decipher.final("utf8");

  return decrypted;
}

module.exports = {
  encryptData,
  decryptData,
};