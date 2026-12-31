// Imports
const multer = require("multer");

const {
  processBusinessImage,
  ImageProcessingError,
  MAX_INPUT_SIZE,
} = require("../services/imageService");

// Image Upload Configuration
const MAX_CONCURRENT_UPLOADS = 2;

const activeUsers = new Set();

let activeUploads = 0;

const allowedTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

// Multer Configuration
const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: MAX_INPUT_SIZE,
    files: 2,
    fields: 60,
    fieldSize: 8 * 1024,
    fieldNameSize: 100,
    parts: 65,
  },

  fileFilter: function (req, file, cb) {
    if (!allowedTypes.includes(file.mimetype)) {
      return cb(
        new ImageProcessingError(
          "Only JPG, JPEG, PNG and WebP images are allowed",
          415,
          file.fieldname,
        ),
      );
    }

    cb(null, true);
  },
});

// Allowed Image Fields
const uploadFields = upload.fields([
  { name: "businessLogo", maxCount: 1 },
  { name: "signature", maxCount: 1 },
]);

// Upload Error Handling
function handleUploadError(resp, error) {
  if (resp.destroyed || resp.writableEnded) {
    return;
  }

  if (error instanceof ImageProcessingError) {
    return resp.status(error.statusCode).json({
      status: false,
      message: error.message,
      field: error.field || undefined,
    });
  }

  if (error instanceof multer.MulterError) {
    const errors = {
      LIMIT_FILE_SIZE: {
        statusCode: 413,
        message: "Image size cannot exceed 20 MB",
      },
      LIMIT_FILE_COUNT: {
        statusCode: 400,
        message: "Maximum two images are allowed",
      },
      LIMIT_UNEXPECTED_FILE: {
        statusCode: 400,
        message: "Unexpected or duplicate image field",
      },
      LIMIT_FIELD_COUNT: {
        statusCode: 400,
        message: "Too many form fields",
      },
      LIMIT_FIELD_VALUE: {
        statusCode: 413,
        message: "Form field value is too large",
      },
      LIMIT_FIELD_KEY: {
        statusCode: 400,
        message: "Form field name is too long",
      },
      LIMIT_PART_COUNT: {
        statusCode: 400,
        message: "Too many form parts",
      },
      MISSING_FIELD_NAME: {
        statusCode: 400,
        message: "Form field name is required",
      },
    };

    const result = errors[error.code] || {
      statusCode: 400,
      message: "Invalid file upload",
    };

    return resp.status(result.statusCode).json({
      status: false,
      message: result.message,
      field: error.field || undefined,
    });
  }

  // Invalid Multipart Request
  if (
    [
      "Unexpected end of form",
      "Multipart: Boundary not found",
      "Malformed part header",
    ].includes(error.message)
  ) {
    return resp.status(400).json({
      status: false,
      message: "Invalid upload request",
    });
  }

  return resp.status(500).json({
    status: false,
    message: "Unable to process uploaded images",
  });
}

// Validate and Process Business Images
function uploadBusinessImages(req, resp, next) {
  // Allow JSON Requests Without Upload Processing
  if (!req.is("multipart/form-data")) {
    return next();
  }

  resp.set("Cache-Control", "no-store");

  const userId = req.user?.id;

  if (!userId) {
    return resp.status(401).json({
      status: false,
      message: "Authentication required",
    });
  }

  // Prevent Parallel Uploads From Same User
  if (activeUsers.has(userId)) {
    resp.set("Retry-After", "5");

    return resp.status(429).json({
      status: false,
      message: "Please wait for your previous upload to finish",
    });
  }

  // Protect Server Memory
  if (activeUploads >= MAX_CONCURRENT_UPLOADS) {
    resp.set("Retry-After", "5");

    return resp.status(503).json({
      status: false,
      message: "Image processing is busy. Please try again shortly",
    });
  }

  activeUploads++;
  activeUsers.add(userId);

  let released = false;
  let processing = false;
  let closed = false;

  // Release Upload Processing Slot
  function releaseUpload() {
    if (released) {
      return;
    }

    released = true;

    activeUploads--;
    activeUsers.delete(userId);

    resp.removeListener("close", handleConnectionClose);
  }

  // Handle Disconnected Client
  function handleConnectionClose() {
    closed = true;

    if (!processing) {
      releaseUpload();
    }
  }

  resp.once("close", handleConnectionClose);

  // Receive and Process Uploaded Images
  try {
    uploadFields(req, resp, async function (error) {
      if (closed || released || resp.destroyed) {
        releaseUpload();
        return;
      }

      processing = true;

      try {
        if (error) {
          return handleUploadError(resp, error);
        }

        const files = Object.values(req.files || {}).flat();

        for (const file of files) {
          if (closed || resp.destroyed) {
            return;
          }

          const result = await processBusinessImage(
            file,
            file.fieldname,
          );

          file.buffer = result.buffer;
          file.mimetype = result.mimeType;
          file.size = result.size;
          file.width = result.width;
          file.height = result.height;
          file.format = result.format;
          file.originalSize = result.originalSize;
        }
      } catch (error) {
        return handleUploadError(resp, error);
      } finally {
        processing = false;
        releaseUpload();
      }

      if (!closed && !resp.destroyed) {
        next();
      }
    });
  } catch (error) {
    releaseUpload();

    return handleUploadError(resp, error);
  }
}

// Export Middleware
module.exports = uploadBusinessImages;