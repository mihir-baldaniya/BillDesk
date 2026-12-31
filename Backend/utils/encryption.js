// Imports
const crypto = require("crypto");

require("dotenv").config();

// Encryption Configuration
const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;
const AUTH_TAG_LENGTH = 16;

// Validate Encryption Key
const encryptionKey = process.env.ENCRYPTION_KEY || "";

if (!/^[a-fA-F0-9]{64}$/.test(encryptionKey)) {
  throw new Error("Invalid encryption key");
}

const key = Buffer.from(encryptionKey, "hex");

// Encrypt Private Data
function encryptData(data) {
  if (data === "" || data === null || data === undefined) {
    return "";
  }

  if (typeof data !== "string") {
    throw new TypeError("Encryption data must be a string");
  }

  // Encrypt Using Random IV
  const iv = crypto.randomBytes(IV_LENGTH);

  const cipher = crypto.createCipheriv(
    ALGORITHM,
    key,
    iv,
    {
      authTagLength: AUTH_TAG_LENGTH,
    },
  );

  const encrypted = Buffer.concat([
    cipher.update(data, "utf8"),
    cipher.final(),
  ]);

  const authTag = cipher.getAuthTag();

  return [
    iv.toString("hex"),
    authTag.toString("hex"),
    encrypted.toString("hex"),
  ].join(":");
}

// Decrypt Private Data
function decryptData(data) {
  if (data === "" || data === null || data === undefined) {
    return "";
  }

  if (typeof data !== "string") {
    throw new TypeError("Invalid encrypted data");
  }

  // Validate Encrypted Data Format
  const parts = data.split(":");

  if (parts.length !== 3) {
    throw new Error("Invalid encrypted data format");
  }

  const [iv, authTag, encrypted] = parts;

  if (
    !/^[a-fA-F0-9]{24}$/.test(iv) ||
    !/^[a-fA-F0-9]{32}$/.test(authTag) ||
    !/^(?:[a-fA-F0-9]{2})+$/.test(encrypted)
  ) {
    throw new Error("Invalid encrypted data format");
  }

  // Decrypt and Verify Data Integrity
  try {
    const decipher = crypto.createDecipheriv(
      ALGORITHM,
      key,
      Buffer.from(iv, "hex"),
      {
        authTagLength: AUTH_TAG_LENGTH,
      },
    );

    decipher.setAuthTag(
      Buffer.from(authTag, "hex"),
    );

    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(encrypted, "hex")),
      decipher.final(),
    ]);

    return decrypted.toString("utf8");
  } catch (error) {
    throw new Error("Unable to decrypt private data");
  }
}

// Export Encryption Functions
module.exports = {
  encryptData,
  decryptData,
};