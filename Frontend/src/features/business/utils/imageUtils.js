// Image Configuration
const LOGO_SIZE = 512;
const MAX_LOGO_SIZE = 500000;
const MAX_IMAGE_PIXELS = 25000000;

const SIGNATURE_WIDTH = 1024;
const SIGNATURE_HEIGHT = 512;

// Image Compression Quality
const compressionQualities = [
  0.98, 0.95, 0.9, 0.85, 0.75, 0.65, 0.5, 0.35, 0.2, 0.1,
];

// Calculate Logo Image Size
function getImageSize(image, mode, zoom) {
  const width = image.naturalWidth;
  const height = image.naturalHeight;

  const scale =
    mode === "fill"
      ? Math.max(LOGO_SIZE / width, LOGO_SIZE / height)
      : Math.min(LOGO_SIZE / width, LOGO_SIZE / height);

  return {
    width: width * scale * zoom,
    height: height * scale * zoom,
  };
}

// Restrict Logo Image Position
function restrictPosition(image, mode, zoom, position) {
  const { width, height } = getImageSize(image, mode, zoom);

  const maxX = Math.abs(width - LOGO_SIZE) / 2;
  const maxY = Math.abs(height - LOGO_SIZE) / 2;

  return {
    x: Math.max(-maxX, Math.min(maxX, position.x)),
    y: Math.max(-maxY, Math.min(maxY, position.y)),
  };
}

// Draw Logo on Canvas
function drawLogo(canvas, image, mode, zoom, position) {
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Image processing is unavailable");
  }

  const { width, height } = getImageSize(image, mode, zoom);

  const offset = restrictPosition(image, mode, zoom, position);

  const x = (LOGO_SIZE - width) / 2 + offset.x;
  const y = (LOGO_SIZE - height) / 2 + offset.y;

  canvas.width = LOGO_SIZE;
  canvas.height = LOGO_SIZE;

  context.clearRect(0, 0, LOGO_SIZE, LOGO_SIZE);

  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";

  context.drawImage(image, x, y, width, height);
}

// Convert Canvas to Image Blob
function canvasToBlob(canvas, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Unable to process image"));
          return;
        }

        resolve(blob);
      },
      "image/webp",
      quality
    );
  });
}

// Compress Canvas Image Below 500 KB
async function compressCanvas(canvas, fileName) {
  for (const quality of compressionQualities) {
    const blob = await canvasToBlob(canvas, quality);

    if (blob.size < MAX_LOGO_SIZE) {
      // WebP Image
      if (blob.type === "image/webp") {
        return new File([blob], `${fileName}.webp`, { type: blob.type });
      }

      // PNG Fallback
      if (blob.type === "image/png") {
        return new File([blob], `${fileName}.png`, { type: blob.type });
      }
    }

    // PNG Does Not Support WebP Quality Compression
    if (blob.type !== "image/webp") {
      break;
    }
  }

  throw new Error("Unable to compress image below 500 KB");
}

// Validate Image Resolution
function validateImageResolution(image) {
  const width = image.naturalWidth;
  const height = image.naturalHeight;

  if (!width || !height || width * height > MAX_IMAGE_PIXELS) {
    throw new Error("Invalid or unsupported image resolution");
  }
}

// Crop and Compress Business Logo
async function compressLogo(image, mode, zoom, position) {
  validateImageResolution(image);

  const canvas = document.createElement("canvas");

  drawLogo(canvas, image, mode, zoom, position);

  return compressCanvas(canvas, "business-logo");
}

// Compress Business Signature
async function compressSignature(file) {
  const imageUrl = URL.createObjectURL(file);

  try {
    // Load Signature Image
    const image = await new Promise((resolve, reject) => {
      const selectedImage = new Image();

      selectedImage.onload = () => {
        resolve(selectedImage);
      };

      selectedImage.onerror = () => {
        reject(new Error("Unable to open signature image"));
      };

      selectedImage.src = imageUrl;
    });

    // Validate Image Resolution
    validateImageResolution(image);

    const width = image.naturalWidth;
    const height = image.naturalHeight;

    // Calculate Signature Dimensions
    const scale = Math.min(
      SIGNATURE_WIDTH / width,
      SIGNATURE_HEIGHT / height,
      1
    );

    const canvas = document.createElement("canvas");

    canvas.width = Math.max(1, Math.round(width * scale));

    canvas.height = Math.max(1, Math.round(height * scale));

    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error("Image processing is unavailable");
    }

    // Preserve Transparent Background
    context.clearRect(0, 0, canvas.width, canvas.height);

    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";

    // Draw Signature on Canvas
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    // Compress Signature
    return await compressCanvas(canvas, "business-signature");
  } finally {
    URL.revokeObjectURL(imageUrl);
  }
}

// Export Image Utilities
export {
  LOGO_SIZE,
  MAX_IMAGE_PIXELS,
  restrictPosition,
  drawLogo,
  compressLogo,
  compressSignature,
};

// Function	Responsibility
// getImageSize()	Calculate logo dimensions
// restrictPosition()	Control image position during cropping
// drawLogo()	Draw cropped logo on canvas
// canvasToBlob()	Convert canvas into image
// compressCanvas()	Common compression logic
// validateImageResolution()	Validate maximum image resolution
// compressLogo()	Generate square business logo
// compressSignature()	Resize and compress business signature