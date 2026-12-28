// Imports
const puppeteer = require("puppeteer");
const path = require("path");
const { readFile } = require("fs/promises");

// Supported Paper Widths
const paperSizes = {
  A4: 794,
  "58mm": 219,
  "80mm": 302,
};

// Convert Private Cloudinary Image into Embedded Image
async function embedImage(imageUrl) {
  if (!imageUrl) return "";

  const url = new URL(imageUrl);

  // Allow Trusted Cloudinary Download URLs Only
  if (url.origin !== "https://api.cloudinary.com") {
    throw new Error("Invalid invoice image URL");
  }

  const response = await fetch(url, {
    redirect: "error",
    signal: AbortSignal.timeout(10000),
  });

  if (!response.ok) {
    throw new Error("Unable to load invoice image");
  }

  const contentType = response.headers.get("content-type");
  const allowedTypes = ["image/webp", "image/png", "image/jpeg"];

  if (!allowedTypes.includes(contentType)) {
    throw new Error("Invalid invoice image format");
  }

  const buffer = Buffer.from(await response.arrayBuffer());

  if (buffer.length > 2 * 1024 * 1024) {
    throw new Error("Invoice image is too large");
  }

  return `data:${contentType};base64,${buffer.toString("base64")}`;
}

// Generate PDF from HTML
async function generateInvoicePdf(html, paperSize = "A4") {
  // Validate Paper Size
  if (!Object.hasOwn(paperSizes, paperSize)) {
    throw new Error("Invalid invoice paper size");
  }

  const browser = await puppeteer.launch({
    headless: true,
  });

  try {
    const page = await browser.newPage();

    // Disable JavaScript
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
    await page.evaluate(() => document.fonts.ready.then(() => true));

    // PDF Settings
    const options = {
      printBackground: true,
      displayHeaderFooter: false,
      margin: {
        top: 0,
        bottom: 0,
        left: 0,
        right: 0,
      },
    };

    // A4 Paper
    if (paperSize === "A4") {
      options.format = "A4";
    } else {
      // Thermal Paper with Automatic Height
      const height = await page.$eval("body", (body) =>
        Math.ceil(body.getBoundingClientRect().height),
      );

      options.width = paperSize;
      options.height = `${Math.max(height + 2, 100)}px`;
    }

    // Return PDF Without Saving to Disk
    const pdf = await page.pdf(options);

    return Buffer.from(pdf);
  } finally {
    await browser.close();
  }
}

// Generate PDF from Authorized Saved Invoice Data
async function generateSavedInvoicePdf(invoice) {
  // Import Generated React Templates
  const { renderInvoice } = require("../generated/invoiceRenderer.cjs");

  // Load Generated Template CSS
  const css = await readFile(
    path.join(__dirname, "../generated/invoiceRenderer.css"),
    "utf8",
  );

  // Embed Business Logo and Signature
  const businessLogo = await embedImage(
    invoice.businessInfo.businessLogo,
  );

  const signature = await embedImage(invoice.signature);

  // Prepare Invoice for PDF Rendering
  const invoiceData = {
    ...invoice,
    businessInfo: {
      ...invoice.businessInfo,
      businessLogo,
    },
    signature,
  };

  // Render Selected Invoice Template
  const content = renderInvoice(invoiceData);

  // Prepare Complete HTML Document
  const html = `
    <!DOCTYPE html>
    <html>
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

  // Generate PDF
  return generateInvoicePdf(html, invoice.paperSize ?? "A4");
}

// Export PDF Service
module.exports = {
  generateInvoicePdf,
  generateSavedInvoicePdf,
};