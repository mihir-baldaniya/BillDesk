// Imports
const puppeteer = require("puppeteer");

// Available Paper Sizes
const paperSizes = {
  A4: 794,
  "58mm": 219,
  "80mm": 302,
};

// Generate Invoice PDF
async function generateInvoicePdf(html, paperSize = "A4") {
  // Validate Paper Size
  if (!Object.hasOwn(paperSizes, paperSize)) {
    throw new Error("Invalid invoice paper size");
  }

  // Launch Browser
  const browser = await puppeteer.launch({
    headless: true,
  });

  try {
    // Create Browser Page
    const page = await browser.newPage();

    // Disable Page JavaScript
    await page.setJavaScriptEnabled(false);

    // Allow Embedded Resources Only
    await page.setRequestInterception(true);

    page.on("request", (request) => {
      if (request.url().startsWith("data:")) {
        return request.continue();
      }

      return request.abort();
    });

    // Set Document Width
    await page.setViewport({
      width: paperSizes[paperSize],
      height: 1123,
    });

    // Load Invoice HTML
    await page.setContent(html, {
      waitUntil: "load",
      timeout: 15000,
    });

    // Apply Print Styles
    await page.emulateMediaType("print");

    // Common PDF Settings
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

    // Standard A4 PDF
    if (paperSize === "A4") {
      options.format = "A4";
    } else {
      // Thermal PDF with Automatic Height
      const height = await page.$eval("body", (body) =>
        Math.ceil(body.getBoundingClientRect().height),
      );

      options.width = paperSize;
      options.height = `${Math.max(height + 2, 100)}px`;
    }

    // Generate PDF Buffer
    const pdf = await page.pdf(options);

    return Buffer.from(pdf);
  } finally {
    // Close Browser After Generation
    await browser.close();
  }
}

// Export PDF Service
module.exports = {
  generateInvoicePdf,
};