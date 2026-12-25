const multer = require("multer");
const sharp = require("sharp");

const MAX_FILE_SIZE = 1024 * 1024;

const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

// Multer Configuration
const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 2,
    fields: 25,
    fieldSize: 8 * 1024,
    parts: 30,
  },

  fileFilter: function (req, file, cb) {
    if (!allowedTypes.includes(file.mimetype)) {
      return cb(new Error("Only JPG, PNG and WEBP images are allowed"));
    }

    cb(null, true);
  },
});

// Allowed Image Fields only one image upload 
const uploadFields = upload.fields([
  { name: "businessLogo", maxCount: 1 },
  { name: "signature", maxCount: 1 },
]);

// Validate and Optimize Uploaded Images
function uploadBusinessImages(req, resp, next) {
  uploadFields(req, resp, async function (error) {
    if (error) {
      return resp.status(400).json({
        status: false,
        message:
          error.code === "LIMIT_FILE_SIZE"
            ? "Image size must not exceed 1 MB"
            : "Invalid image upload. Only JPG, PNG and WEBP are allowed",
      });
    }

    try {
      const files = Object.values(req.files || {}).flat();

      for (const file of files) {
        const image = sharp(file.buffer, {
          limitInputPixels: 16000000,
          failOn: "warning",
        });

        const metadata = await image.metadata();

        // Validate Actual Image Format
        if (
          !["jpeg", "png", "webp"].includes(metadata.format) ||
          (metadata.pages || 1) > 1
        ) {
          return resp.status(400).json({
            status: false,
            message: "Please upload a valid static image",
          });
        }

        // Resize and Optimize Image
        file.buffer = await image
          .autoOrient()
          .resize({
            width: 1600,
            height: 1600,
            fit: "inside",
            withoutEnlargement: true,
          })
          .webp({ quality: 90 })
          .toBuffer();

        if (file.buffer.length > MAX_FILE_SIZE) {
          return resp.status(400).json({
            status: false,
            message: "Please upload a smaller image",
          });
        }

        file.mimetype = "image/webp";
        file.size = file.buffer.length;
      }
    } catch (error) {
      return resp.status(400).json({
        status: false,
        message: "Invalid or unsupported image",
      });
    }

    next();
  });
}

module.exports = uploadBusinessImages;
