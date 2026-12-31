const cloudinary = require("../config/cloudinary");
const Details = require("../models/Details");
const { randomUUID } = require("crypto");
const { MAX_OUTPUT_SIZE } = require("./imageService");

// Cloudinary Configuration
const IMAGE_FOLDER = "billdesk/businesses";
const IMAGE_URL_EXPIRY = 5 * 60;

const imageFields = ["businessLogo", "signature"];

// Cloudinary Service Error
class CloudinaryServiceError extends Error {
  constructor(message, statusCode = 502) {
    super(message);

    this.name = "CloudinaryServiceError";
    this.statusCode = statusCode;
  }
}

// Generate Unique Image Public ID
function generatePublicId(userId, field) {
  const ownerId = String(userId || "");

  if (
    !/^[a-fA-F0-9]{24}$/.test(ownerId) ||
    !imageFields.includes(field)
  ) {
    throw new CloudinaryServiceError(
      "Invalid image upload configuration",
      500,
    );
  }

  return `${IMAGE_FOLDER}/${ownerId}/${field}/${randomUUID()}`;
}

// Upload Processed Image
async function uploadImage(file, publicId) {
  if (
    !Buffer.isBuffer(file?.buffer) ||
    !file.buffer.length ||
    file.buffer.length >= MAX_OUTPUT_SIZE ||
    file.mimetype !== "image/webp"
  ) {
    throw new CloudinaryServiceError(
      "Image must be processed before uploading",
      500,
    );
  }

  let result;

  try {
    result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          resource_type: "image",
          type: "authenticated",
          public_id: publicId,
          overwrite: false,
          disable_promise: true,
        },
        function (error, result) {
          if (error) {
            return reject(error);
          }

          resolve(result);
        },
      );

      stream.once("error", reject);
      stream.end(file.buffer);
    });
  } catch (error) {
    throw new CloudinaryServiceError(
      "Unable to upload business image",
    );
  }

  // Verify Uploaded Image
  if (
    !result ||
    result.public_id !== publicId ||
    result.resource_type !== "image" ||
    result.type !== "authenticated" ||
    result.format !== "webp" ||
    !Number.isInteger(result.bytes) ||
    result.bytes <= 0 ||
    result.bytes >= MAX_OUTPUT_SIZE
  ) {
    throw new CloudinaryServiceError(
      "Uploaded image validation failed",
    );
  }

  return result.public_id;
}

// Upload Business Logo and Signature
async function uploadImages(req, result, uploadedImages) {
  for (const field of imageFields) {
    const file = req.files?.[field]?.[0];

    if (!file) {
      continue;
    }

    const publicId = generatePublicId(req.user.id, field);

    // Track New Image for Failed Operation Cleanup
    uploadedImages.push(publicId);

    result[field] = await uploadImage(file, publicId);
  }
}

// Generate Temporary Authenticated Image URL
function getImageUrl(publicId) {
  if (!publicId) {
    return "";
  }

  return cloudinary.utils.private_download_url(
    publicId,
    "webp",
    {
      resource_type: "image",
      type: "authenticated",
      expires_at:
        Math.floor(Date.now() / 1000) + IMAGE_URL_EXPIRY,
      attachment: false,
    },
  );
}

// Remove Newly Uploaded Uncommitted Images
async function removeUncommittedImages(uploadedImages = []) {
  const failedImages = [];

  for (const publicId of new Set(uploadedImages)) {
    try {
      const exists = await Details.exists({
        $or: [
          { businessLogo: publicId },
          { signature: publicId },
        ],
      });

      if (exists) {
        continue;
      }

      const result = await cloudinary.uploader.destroy(
        publicId,
        {
          resource_type: "image",
          type: "authenticated",
          invalidate: true,
        },
      );

      if (!["ok", "not found"].includes(result?.result)) {
        failedImages.push(publicId);
      }
    } catch (error) {
      failedImages.push(publicId);
    }
  }

  if (failedImages.length) {
    console.error("Unable to clean up some uploaded images");
  }

  return failedImages;
}

// Export Cloudinary Service
module.exports = {
  uploadImages,
  getImageUrl,
  removeUncommittedImages,
  CloudinaryServiceError,
};