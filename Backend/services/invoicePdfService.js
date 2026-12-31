// Imports
const puppeteer = require("puppeteer");
const path = require("path");
const { readFile } = require("fs/promises");

// PDF Configuration
const MAX_IMAGE_SIZE = 2 * 1024 * 1024;
const MAX_CONCURRENT_PDFS = 2;

let activePdfRequests = 0;

// Supported Paper Widths
const paperSizes = {
  A4: 794,
  "58mm": 219,
  "80mm": 302,
};

const allowedImageTypes = [
  "image/webp",
  "image/png",
  "image/jpeg",
];

// PDF Service Error
class InvoicePdfBusyError extends Error {
  constructor() {
    super("PDF service is busy");
    this.name = "InvoicePdfBusyError";
  }
}

// Limit Concurrent PDF Generation
async function withPdfSlot(callback) {
  if (activePdfRequests >= MAX_CONCURRENT_PDFS) {
    throw new InvoicePdfBusyError();
  }

  activePdfRequests++;

  try {
    return await callback();
  } finally {
    activePdfRequests--;
  }
}

// Convert Private Cloudinary Image into Embedded Image
async function embedImage(imageUrl) {
  if (!imageUrl) {
    return "";
  }

  const url = new URL(imageUrl);

  // Validate Trusted Cloudinary URL
  if (
    url.origin !== "https://api.cloudinary.com" ||
    url.username ||
    url.password
  ) {
    throw new Error("Invalid invoice image URL");
  }

  // Download Invoice Image
  const response = await fetch(url, {
    redirect: "error",
    signal: AbortSignal.timeout(10000),
  });

  if (!response.ok || !response.body) {
    await response.body?.cancel();

    throw new Error("Unable to load invoice image");
  }

  // Validate Image Format
  const contentType = (
    response.headers.get("content-type") || ""
  )
    .split(";")[0]
    .trim()
    .toLowerCase();

  if (!allowedImageTypes.includes(contentType)) {
    await response.body.cancel();

    throw new Error("Invalid invoice image format");
  }

  // Validate Declared Image Size
  const contentLength = Number(
    response.headers.get("content-length"),
  );

  if (contentLength > MAX_IMAGE_SIZE) {
    await response.body.cancel();

    throw new Error("Invoice image is too large");
  }

  // Download Image with Memory Limit
  const chunks = [];
  let totalSize = 0;

  for await (const chunk of response.body) {
    totalSize += chunk.byteLength;

    if (totalSize > MAX_IMAGE_SIZE) {
      throw new Error("Invoice image is too large");
    }

    chunks.push(Buffer.from(chunk));
  }

  if (totalSize === 0) {
    throw new Error("Invoice image is empty");
  }

  const buffer = Buffer.concat(chunks, totalSize);

  return `data:${contentType};base64,${buffer.toString("base64")}`;
}

// Render PDF from HTML
async function renderPdf(html, paperSize = "A4") {
  // Validate Paper Size
  if (!Object.hasOwn(paperSizes, paperSize)) {
    throw new Error("Invalid invoice paper size");
  }

  if (typeof html !== "string" || !html.trim()) {
    throw new Error("Invalid invoice content");
  }

  // Launch PDF Browser
  const browser = await puppeteer.launch({
    headless: true,
  });

  try {
    const page = await browser.newPage();

    // Disable Page JavaScript
    await page.setJavaScriptEnabled(false);

    // Block External Requests
    await page.setRequestInterception(true);

    page.on("request", (request) => {
      if (request.url().startsWith("data:")) {
        return request.continue();
      }

      return request.abort();
    });

    // Set Invoice Dimensions
    await page.setViewport({
      width: paperSizes[paperSize],
      height: paperSize === "A4" ? 1123 : 100,
    });

    // Load Invoice Content
    await page.setContent(html, {
      waitUntil: "load",
      timeout: 15000,
    });

    await page.emulateMediaType("print");

    // Wait for Document Fonts
    await page.evaluate(() =>
      document.fonts.ready.then(() => true),
    );

    // PDF Settings
    const options = {
      printBackground: true,
      displayHeaderFooter: false,
      timeout: 30000,
      margin: {
        top: 0,
        bottom: 0,
        left: 0,
        right: 0,
      },
    };

    // Configure A4 or Thermal Paper
    if (paperSize === "A4") {
      options.format = "A4";
    } else {
      const height = await page.$eval("body", (body) =>
        Math.ceil(body.getBoundingClientRect().height),
      );

      options.width = paperSize;
      options.height = `${Math.max(height + 2, 100)}px`;
    }

    // Generate PDF in Memory
    const pdf = await page.pdf(options);

    return Buffer.from(pdf);
  } finally {
    await browser.close();
  }
}

// Generate PDF from HTML
async function generateInvoicePdf(html, paperSize = "A4") {
  return withPdfSlot(() => renderPdf(html, paperSize));
}

// Generate PDF from Saved Invoice
async function generateSavedInvoicePdf(invoice) {
  return withPdfSlot(async () => {
    // Validate Saved Invoice
    if (!invoice?.businessInfo) {
      throw new Error("Invalid saved invoice information");
    }

    // Import Generated Invoice Templates
    const {
      renderInvoice,
    } = require("../generated/invoiceRenderer.cjs");

    // Load Invoice Template CSS
    const css = await readFile(
      path.join(__dirname, "../generated/invoiceRenderer.css"),
      "utf8",
    );

    // Embed Business Logo and Signature
    const businessLogo = await embedImage(
      invoice.businessInfo.businessLogo,
    );

    const signature = await embedImage(invoice.signature);

    // Prepare Invoice Rendering Data
    const invoiceData = {
      ...invoice,
      businessInfo: {
        ...invoice.businessInfo,
        businessLogo,
      },
      signature,
    };

    // Configure Invoice Language
    const language =
      typeof invoice.language === "string" &&
      /^[a-z]{2,3}(-[a-zA-Z0-9]{2,8})*$/.test(invoice.language)
        ? invoice.language
        : "en";

    // Render Selected Invoice Template
    const content = renderInvoice(invoiceData);

    // Prepare HTML Document
    const html = `
      <!DOCTYPE html>
      <html lang="${language}">
        <head>
          <meta charset="UTF-8">
          <title>Invoice</title>

          <style>
            ${css}

            html, body {
              margin: 0;
              padding: 0;
              background: #ffffff;
            }
          </style>
        </head>

        <body>
          ${content}
        </body>
      </html>
    `;

    // Generate Invoice PDF
    return renderPdf(html, invoice.paperSize ?? "A4");
  });
}

// Export PDF Service
module.exports = {
  generateInvoicePdf,
  generateSavedInvoicePdf,
};