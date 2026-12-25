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

const imageFields = ["businessLogo", "signature"];

const privateSelection = privateFields.map((field) => `+${field}`).join(" ");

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

  if (!data.businessName) {
    return { message: "Business name is required" };
  }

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

  if (!documentLabels.includes(data.documentLabel)) {
    return { message: "Invalid document label" };
  }

  if (data.documentLabel === "Custom") {
    if (!data.customLabel) {
      return { message: "Custom label is required" };
    }
  } else {
    data.customLabel = "";
  }

  if (!currencies.some((item) => item.code === data.defaultCurrency)) {
    return { message: "Invalid currency" };
  }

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

// Encrypt Private Fields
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
async function uploadImages(req, result, newImages, oldImages = []) {
  for (const field of imageFields) {
    const file = req.files?.[field]?.[0];

    if (file) {
      const publicId = `billdesk/businesses/${req.user.id}/${field}/${randomUUID()}`;

      newImages.push(publicId);

      if (result[field]) {
        oldImages.push(result[field]);
      }

      result[field] = await uploadImage(file, publicId);
    }
  }
}

// Delete Unused Images
async function removeUnusedImages(images) {
  for (const publicId of images) {
    try {
      const exists = await Details.exists({
        $or: [{ businessLogo: publicId }, { signature: publicId }],
      });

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
function getDetailsData(result) {
  const data = {
    _id: result._id,
  };

  for (const field of normalFields) {
    data[field] = result[field];
  }

  for (const field of privateFields) {
    data[field] = decryptData(result[field]);
  }

  data.businessLogo = getImageUrl(result.businessLogo);
  data.signature = getImageUrl(result.signature);
  data.termsAccepted = result.termsAccepted;
  data.termsAcceptedAt = result.termsAcceptedAt;
  data.termsVersion = result.termsVersion;

  return data;
}

// Common Error Handling
function handleError(resp, error, message) {
  if (error.code === 11000) {
    return resp.status(409).json({
      status: false,
      message: "Business profile already exists",
    });
  }

  if (error.name === "ValidationError") {
    return resp.status(400).json({
      status: false,
      message: "Invalid business information",
    });
  }

  if (error.name === "VersionError") {
    return resp.status(409).json({
      status: false,
      message: "Business profile changed. Please try again",
    });
  }

  return resp.status(500).json({
    status: false,
    message,
  });
}

// POST - Create Business Details
async function handleDetailsInsert(req, resp) {
  const uploadedImages = [];

  try {
    const userId = req.user.id;
    const body = req.body ?? {};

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

    await result.validate();
    await uploadImages(req, result, uploadedImages);
    await result.save();

    return resp.status(201).json({
      status: true,
      message: "Business details saved successfully",
    });
  } catch (error) {
    await removeUnusedImages(uploadedImages);

    return handleError(resp, error, "Unable to save business details");
  }
}

// GET - Business Details
async function handleDetailsGet(req, resp) {
  try {
    const userId = req.user.id;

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

    resp.set("Cache-Control", "no-store");

    return resp.status(200).json({
      status: true,
      message: "Business details found",
      data: getDetailsData(result),
    });
  } catch (error) {
    return handleError(resp, error, "Unable to get business details");
  }
}

// PUT - Update Business Details
async function handleDetailsUpdate(req, resp) {
  const uploadedImages = [];
  const oldImages = [];

  try {
    const userId = req.user.id;
    const body = req.body ?? {};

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

    // Check Updated Terms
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

    // Update Business Information
    result.set(encryptDetails(validation.data));

    await result.validate();
    await uploadImages(req, result, uploadedImages, oldImages);
    await result.save();

    // Delete Replaced Images
    await removeUnusedImages(oldImages);

    return resp.status(200).json({
      status: true,
      message: "Business details updated successfully",
    });
  } catch (error) {
    await removeUnusedImages(uploadedImages);

    return handleError(resp, error, "Unable to update business details");
  }
}

// GET - Business Setup Status
async function handleDetailsStatus(req, resp) {
  try {
    const userId = req.user.id;

    // Get Business Summary
    const result = await Details.findOne({ userId }).select(
      "businessName businessLogo defaultCurrency invoiceLanguage documentLabel customLabel -_id",
    );

    resp.set("Cache-Control", "no-store");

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

module.exports = {
  handleDetailsInsert,
  handleDetailsGet,
  handleDetailsUpdate,
  handleDetailsStatus,
  handleInvoiceOptions,
};


// API	Logic
// handleDetailsInsert	Check existing profile → Validate → Encrypt → Upload → Save
// handleDetailsGet	Find business → Decrypt → Return
// handleDetailsUpdate	Find business → Validate → Encrypt → Update images → Save
// handleDetailsStatus	Check business exists or not
// handleInvoiceOptions	Return dropdown options


// Function	Purpose
// validateDetails()	Validate user input
// hasAcceptedTerms()	Check terms acceptance
// encryptDetails()	Encrypt private information
// uploadImage()	Cloudinary upload
// uploadImages()	Manage logo and signature
// removeUnusedImages()	Delete unused images
// getImageUrl()	Generate temporary image URL
// getDetailsData()	Return authorized business data
// handleError()	Manage common errors