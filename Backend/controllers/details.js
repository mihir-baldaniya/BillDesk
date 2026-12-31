// Imports
const Details = require("../models/Details");
const cloudinary = require("../config/cloudinary");
const { randomUUID } = require("crypto");
const { encryptData, decryptData } = require("../utils/encryption");

const {
  currencies,
  languages,
  documentLabels,
  DEFAULT_CURRENCY,
  DEFAULT_LANGUAGE,
  DEFAULT_DOCUMENT_LABEL,
} = require("../constants/invoiceOptions");

// Terms and Conditions Version
const TERMS_VERSION = "1.0";

// Business Fields
const normalFields = [
  "businessName",
  "city",
  "state",
  "country",
  "documentLabel",
  "customLabel",
  "defaultCurrency",
  "invoiceLanguage",
];

// Private Business Fields
const privateFields = [
  "phone",
  "email",
  "address",
  "taxLabel",
  "taxNumber",
  "upiId",
  "bankName",
  "accountNumber",
  "ifscSwiftCode",
];

// Business Image Fields
const imageFields = ["businessLogo", "signature"];

// Select Private Fields for Authorized Operations
const privateSelection = privateFields
  .map((field) => `+${field}`)
  .join(" ");

// Validate Business Details
function validateDetails(body) {
  const data = {};

  for (const field of [...normalFields, ...privateFields]) {
    const value = body[field] ?? "";

    if (typeof value !== "string") {
      return { message: `Invalid ${field}` };
    }

    if (value.length > 500) {
      return { message: `${field} is too long` };
    }

    data[field] = value.trim();
  }

  // Validate Business Name
  if (!data.businessName) {
    return { message: "Business name is required" };
  }

  // Validate Phone Number
  if (!data.phone) {
    return { message: "Phone number is required" };
  }

  if (!/^\+?[\d\s()-]+$/.test(data.phone)) {
    return { message: "Invalid phone number" };
  }

  const phoneNumber = data.phone.replace(/\D/g, "");

  if (!/^\d{7,15}$/.test(phoneNumber)) {
    return { message: "Invalid phone number" };
  }

  // Validate Email Address
  if (data.email) {
    if (!/^\S+@\S+\.\S+$/.test(data.email)) {
      return { message: "Invalid email address" };
    }
  }

  // Default Invoice Settings
  if (!data.documentLabel) {
    data.documentLabel = DEFAULT_DOCUMENT_LABEL;
  }

  if (!data.defaultCurrency) {
    data.defaultCurrency = DEFAULT_CURRENCY;
  }

  if (!data.invoiceLanguage) {
    data.invoiceLanguage = DEFAULT_LANGUAGE;
  }

  // Validate Document Label
  if (!documentLabels.includes(data.documentLabel)) {
    return { message: "Invalid document label" };
  }

  // Validate Custom Document Label
  if (data.documentLabel === "Custom") {
    if (!data.customLabel) {
      return { message: "Custom label is required" };
    }
  } else {
    data.customLabel = "";
  }

  // Validate Currency
  if (!currencies.some((item) => item.code === data.defaultCurrency)) {
    return { message: "Invalid currency" };
  }

  // Validate Invoice Language
  if (!languages.some((item) => item.code === data.invoiceLanguage)) {
    return { message: "Invalid invoice language" };
  }

  return { data };
}

// Validate Terms and Conditions
function hasAcceptedTerms(body) {
  if (![true, "true"].includes(body.termsAccepted)) {
    return false;
  }

  return body.termsVersion === TERMS_VERSION;
}

// Encrypt Private Business Fields
function encryptDetails(data) {
  const result = { ...data };

  for (const field of privateFields) {
    result[field] = encryptData(data[field]);
  }

  return result;
}

// Upload Image to Cloudinary
function uploadImage(file, publicId) {
  return new Promise((resolve, reject) => {
    cloudinary.uploader
      .upload_stream(
        {
          resource_type: "image",
          type: "authenticated",
          public_id: publicId,
          format: "webp",
          overwrite: false,
        },
        function (error, result) {
          if (error) {
            return reject(error);
          }

          resolve(result.public_id);
        },
      )
      .end(file.buffer);
  });
}

// Upload or Replace Business Images
// Previous images are retained because historical invoices
// may still reference the original logo or signature.
async function uploadImages(req, result, newImages) {
  for (const field of imageFields) {
    const file = req.files?.[field]?.[0];

    if (file) {
      // Generate Unique Cloudinary Public ID
      const publicId =
        `billdesk/businesses/${req.user.id}/${field}/${randomUUID()}`;

      // Track Newly Uploaded Images
      newImages.push(publicId);

      // Upload Image and Save Public ID
      result[field] = await uploadImage(file, publicId);
    }
  }
}

// Delete Unused Images
// Cleans up newly uploaded images when a business
// profile creation or update operation fails.
async function removeUnusedImages(images) {
  for (const publicId of images) {
    try {
      // Check Whether Image is Used by a Business Profile
      const exists = await Details.exists({
        $or: [
          { businessLogo: publicId },
          { signature: publicId },
        ],
      });

      // Delete Image Only If It Is Not Referenced
      if (!exists) {
        await cloudinary.uploader.destroy(publicId, {
          resource_type: "image",
          type: "authenticated",
          invalidate: true,
        });
      }
    } catch (error) {
      console.error("Unable to remove unused image");
    }
  }
}

// Generate Temporary Image URL
// Authenticated Cloudinary images expire after five minutes.
function getImageUrl(publicId) {
  if (!publicId) {
    return "";
  }

  return cloudinary.utils.private_download_url(publicId, "webp", {
    resource_type: "image",
    type: "authenticated",
    expires_at: Math.floor(Date.now() / 1000) + 300,
    attachment: false,
  });
}

// Return Business Details
// Decrypt private information only for the authorized user.
function getDetailsData(result) {
  const data = {
    _id: result._id,
  };

  // Return Normal Business Fields
  for (const field of normalFields) {
    data[field] = result[field];
  }

  // Decrypt Private Business Fields
  for (const field of privateFields) {
    data[field] = decryptData(result[field]);
  }

  // Generate Temporary Image URLs
  data.businessLogo = getImageUrl(result.businessLogo);
  data.signature = getImageUrl(result.signature);

  // Return Terms and Conditions Information
  data.termsAccepted = result.termsAccepted;
  data.termsAcceptedAt = result.termsAcceptedAt;
  data.termsVersion = result.termsVersion;

  return data;
}

// Common Error Handling
function handleError(resp, error, message) {
  // Handle Duplicate Business Profile
  if (error.code === 11000) {
    return resp.status(409).json({
      status: false,
      message: "Business profile already exists",
    });
  }

  // Handle Schema Validation Errors
  if (error.name === "ValidationError") {
    return resp.status(400).json({
      status: false,
      message: "Invalid business information",
    });
  }

  // Handle Conflicting Business Profile Updates
  if (error.name === "VersionError") {
    return resp.status(409).json({
      status: false,
      message: "Business profile changed. Please try again",
    });
  }

  // Handle Unexpected Server Errors
  return resp.status(500).json({
    status: false,
    message,
  });
}

// POST - Create Business Details
// Endpoint: /details
async function handleDetailsInsert(req, resp) {
  const uploadedImages = [];

  try {
    const userId = req.user.id;
    const body = req.body ?? {};

    // Check Existing Business Profile
    const exists = await Details.findOne({ userId });

    if (exists) {
      return resp.status(409).json({
        status: false,
        message: "Business profile already exists",
      });
    }

    // Validate Details
    const validation = validateDetails(body);

    if (validation.message) {
      return resp.status(400).json({
        status: false,
        message: validation.message,
      });
    }

    // Validate Terms and Conditions
    if (!hasAcceptedTerms(body)) {
      return resp.status(400).json({
        status: false,
        message: "Please accept the terms and conditions",
      });
    }

    // Create Business Profile
    const result = new Details({
      ...encryptDetails(validation.data),
      userId,
      termsAccepted: true,
      termsAcceptedAt: new Date(),
      termsVersion: TERMS_VERSION,
    });

    // Validate Business Schema
    await result.validate();

    // Upload Business Logo and Signature
    await uploadImages(req, result, uploadedImages);

    // Save Business Profile
    await result.save();

    return resp.status(201).json({
      status: true,
      message: "Business details saved successfully",
    });
  } catch (error) {
    // Remove Newly Uploaded Images if Creation Fails
    await removeUnusedImages(uploadedImages);

    return handleError(
      resp,
      error,
      "Unable to save business details",
    );
  }
}

// GET - Business Details
// Endpoint: /details
async function handleDetailsGet(req, resp) {
  try {
    const userId = req.user.id;

    // Get Authenticated User's Business Profile
    const result = await Details.findOne({ userId }).select(
      `${privateSelection} +signature`,
    );

    if (!result) {
      return resp.status(404).json({
        status: false,
        message: "Business details not found",
        data: null,
      });
    }

    // Prevent Caching of Private Business Information
    resp.set("Cache-Control", "no-store");

    // Return Decrypted Business Information
    return resp.status(200).json({
      status: true,
      message: "Business details found",
      data: getDetailsData(result),
    });
  } catch (error) {
    return handleError(
      resp,
      error,
      "Unable to get business details",
    );
  }
}

// PUT - Update Business Details
// Endpoint: /details
async function handleDetailsUpdate(req, resp) {
  const uploadedImages = [];

  try {
    const userId = req.user.id;
    const body = req.body ?? {};

    // Find Existing Business Profile
    const result = await Details.findOne({ userId }).select(
      `${privateSelection} +signature`,
    );

    if (!result) {
      return resp.status(404).json({
        status: false,
        message: "Business details not found",
      });
    }

    // Validate Updated Details
    const validation = validateDetails(body);

    if (validation.message) {
      return resp.status(400).json({
        status: false,
        message: validation.message,
      });
    }

    // Check Updated Terms and Conditions
    if (result.termsVersion !== TERMS_VERSION) {
      if (!hasAcceptedTerms(body)) {
        return resp.status(400).json({
          status: false,
          message: "Please accept the updated terms and conditions",
        });
      }

      result.termsAccepted = true;
      result.termsAcceptedAt = new Date();
      result.termsVersion = TERMS_VERSION;
    }

    // Update and Encrypt Business Information
    result.set(encryptDetails(validation.data));

    // Validate Updated Business Profile
    await result.validate();

    // Upload Updated Business Logo or Signature
    await uploadImages(req, result, uploadedImages);

    // Save Updated Business Profile
    await result.save();

    // Retain Previous Business Images
    // Historical invoices may still reference old logos and signatures.
    // Reference-aware image cleanup will be implemented separately.

    return resp.status(200).json({
      status: true,
      message: "Business details updated successfully",
    });
  } catch (error) {
    // Remove Newly Uploaded Images if Update Fails
    await removeUnusedImages(uploadedImages);

    return handleError(
      resp,
      error,
      "Unable to update business details",
    );
  }
}

// GET - Business Setup Status
// Endpoint: /details/status
async function handleDetailsStatus(req, resp) {
  try {
    const userId = req.user.id;

    // Get Business Summary
    const result = await Details.findOne({ userId }).select(
      "businessName businessLogo defaultCurrency invoiceLanguage documentLabel customLabel -_id",
    );

    // Prevent Caching of Business Information
    resp.set("Cache-Control", "no-store");

    // Return Business Setup Status
    return resp.status(200).json({
      status: true,
      message: result
        ? "Business profile exists"
        : "Business setup required",

      data: {
        isSetupComplete: Boolean(result),
        businessName: result?.businessName ?? "",
        businessLogo: getImageUrl(result?.businessLogo),
        defaultCurrency: result?.defaultCurrency ?? "",
        invoiceLanguage: result?.invoiceLanguage ?? "",
        documentLabel: result?.documentLabel ?? "",
        customLabel: result?.customLabel ?? "",
      },
    });
  } catch (error) {
    return resp.status(500).json({
      status: false,
      message: "Unable to check business status",
    });
  }
}

// GET - Invoice Options
// Endpoint: /details/options
// Returns available currency, language and document label options.
async function handleInvoiceOptions(req, resp) {
  return resp.status(200).json({
    status: true,
    message: "Invoice options found",

    data: {
      currencies,
      languages,
      documentLabels,
      defaultCurrency: DEFAULT_CURRENCY,
      defaultLanguage: DEFAULT_LANGUAGE,
      defaultDocumentLabel: DEFAULT_DOCUMENT_LABEL,
      termsVersion: TERMS_VERSION,
    },
  });
}

// Export Controllers
module.exports = {
  handleDetailsInsert,
  handleDetailsGet,
  handleDetailsUpdate,
  handleDetailsStatus,
  handleInvoiceOptions,
};