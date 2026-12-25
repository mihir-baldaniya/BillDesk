const multer = require("multer");
const { MAX_IMAGE_SIZE } = require("../constants/itemOptions");

// Allowed Image Types
const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

// Upload Configuration
const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: MAX_IMAGE_SIZE,
    files: 1,
    fields: 10,
    fieldSize: 4096,
    parts: 12,
  },
}).single("image");

// Validate Item Image
function itemUpload(req, resp, next) {
  upload(req, resp, async (error) => {
    if (error) {
      if (error.code === "LIMIT_FILE_SIZE") {
        return resp.status(400).json({
          status: false,
          message: "Image size must not exceed 1 MB",
        });
      }

      return resp.status(400).json({
        status: false,
        message: "Invalid image upload",
      });
    }

    try {
      if (req.file) {
        const { fileTypeFromBuffer } = await import("file-type");

        const fileType = await fileTypeFromBuffer(req.file.buffer);

        if (!allowedTypes.includes(fileType?.mime)) {
          return resp.status(400).json({
            status: false,
            message: "Only JPG, PNG and WEBP images are allowed",
          });
        }
      }

      next();
    } catch (error) {
      return resp.status(400).json({
        status: false,
        message: "Unable to validate image",
      });
    }
  });
}

module.exports = itemUpload;