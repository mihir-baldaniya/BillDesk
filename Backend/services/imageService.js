// Image Processing Service
const sharp = require("sharp");

// Image Configuration
const MAX_INPUT_SIZE = 20 * 1000 * 1000;
const MAX_OUTPUT_SIZE = 500 * 1000;
const MAX_IMAGE_PIXELS = 25000000;

const allowedFormats = ["jpeg", "png", "webp"];

const allowedMimeTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

const imageSettings = {
  businessLogo: {
    width: 512,
    height: 512,
    fit: "contain",
    withoutEnlargement: false,
  },
  signature: {
    width: 1024,
    height: 512,
    fit: "inside",
    withoutEnlargement: true,
  },
};

// Image Processing Error
class ImageProcessingError extends Error {
  constructor(message, statusCode = 400, field = "") {
    super(message);

    this.name = "ImageProcessingError";
    this.statusCode = statusCode;
    this.field = field;
  }
}

// Validate Uploaded Image
async function validateImage(file, field) {
  if (!["businessLogo", "signature"].includes(field)) {
    throw new ImageProcessingError(
      "Invalid image field",
      400,
      field,
    );
  }

  if (!Buffer.isBuffer(file?.buffer) || !file.buffer.length) {
    throw new ImageProcessingError(
      "Please upload a valid image",
      400,
      field,
    );
  }

  if (file.buffer.length > MAX_INPUT_SIZE) {
    throw new ImageProcessingError(
      "Image size cannot exceed 20 MB",
      413,
      field,
    );
  }

  // Detect Actual Image Type
  const { fileTypeFromBuffer } = await import("file-type");

  let fileType;

  try {
    fileType = await fileTypeFromBuffer(file.buffer);
  } catch {
    throw new ImageProcessingError(
      "Invalid or damaged image",
      400,
      field,
    );
  }

  if (!fileType || !allowedMimeTypes.includes(fileType.mime)) {
    throw new ImageProcessingError(
      "Only JPG, JPEG, PNG and WebP images are allowed",
      415,
      field,
    );
  }

  return fileType;
}

// Resize and Normalize Image
async function resizeImage(buffer, field) {
  try {
    const image = sharp(buffer, {
      limitInputPixels: MAX_IMAGE_PIXELS,
      failOn: "warning",
    });

    const metadata = await image.metadata();

    if (!allowedFormats.includes(metadata.format)) {
      throw new ImageProcessingError(
        "Unsupported image format",
        415,
        field,
      );
    }

    if ((metadata.pages || 1) > 1) {
      throw new ImageProcessingError(
        "Animated images are not supported",
        400,
        field,
      );
    }

    // Resize Image and Preserve Transparency
    return await image
      .autoOrient()
      .resize({
        ...imageSettings[field],
        background: {
          r: 0,
          g: 0,
          b: 0,
          alpha: 0,
        },
      })
      .toColourspace("srgb")
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
  } catch (error) {
    if (error instanceof ImageProcessingError) {
      throw error;
    }

    if (/pixel limit/i.test(error.message)) {
      throw new ImageProcessingError(
        "Image resolution is too large",
        413,
        field,
      );
    }

    throw new ImageProcessingError(
      "Invalid or damaged image",
      400,
      field,
    );
  }
}

// Compress Image Below 500 KB
async function compressImage(image, field) {
  const qualityLevels = [90, 80, 70, 60, 50, 40, 30, 20];

  const scales =
    field === "signature" ? [1, 0.8, 0.6, 0.4] : [1];

  for (const scale of scales) {
    for (const quality of qualityLevels) {
      const processor = sharp(image.data, {
        raw: {
          width: image.info.width,
          height: image.info.height,
          channels: image.info.channels,
        },
      });

      if (scale < 1) {
        processor.resize({
          width: Math.max(
            1,
            Math.round(image.info.width * scale),
          ),
          height: Math.max(
            1,
            Math.round(image.info.height * scale),
          ),
          fit: "inside",
          withoutEnlargement: true,
        });
      }

      const result = await processor
        .webp({
          quality,
          alphaQuality: 100,
          effort: 4,
        })
        .toBuffer({ resolveWithObject: true });

      if (result.data.length < MAX_OUTPUT_SIZE) {
        return result;
      }
    }
  }

  throw new ImageProcessingError(
    "Unable to compress image below 500 KB",
    413,
    field,
  );
}

// Process Business Logo or Signature
async function processBusinessImage(file, field) {
  await validateImage(file, field);

  const resizedImage = await resizeImage(file.buffer, field);

  const compressedImage = await compressImage(
    resizedImage,
    field,
  );

  return {
    buffer: compressedImage.data,
    format: "webp",
    mimeType: "image/webp",
    size: compressedImage.data.length,
    width: compressedImage.info.width,
    height: compressedImage.info.height,
    originalSize: file.buffer.length,
  };
}

// Export Image Service
module.exports = {
  processBusinessImage,
  ImageProcessingError,
  MAX_INPUT_SIZE,
  MAX_OUTPUT_SIZE,
};