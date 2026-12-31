// Imports
const transporter = require("../config/mailer");

// Validate Customer Email
function isValidEmail(email) {
  return (
    typeof email === "string" &&
    email.length <= 254 &&
    !/[\u0000-\u001F\u007F]/.test(email) &&
    /^[^\s@<>,;:"\\()]+@[^\s@<>,;:"\\()]+\.[^\s@<>,;:"\\()]+$/.test(email)
  );
}

// Prepare Safe Email Text
function safeText(value, fallback = "") {
  if (typeof value !== "string") {
    return fallback;
  }

  return (
    value
      .replace(/[\u0000-\u001F\u007F]/g, " ")
      .trim() || fallback
  );
}

// Send Invoice PDF by Email
async function sendInvoiceEmail(invoice, pdf) {
  // Validate Invoice Information
  if (!invoice?.businessInfo || !invoice?.clientInfo) {
    throw new Error("Invalid invoice information");
  }

  // Validate Customer Email
  const email = invoice.clientInfo.email;

  if (!isValidEmail(email)) {
    throw new Error("Invalid customer email");
  }

  // Validate PDF Attachment
  if (!Buffer.isBuffer(pdf) || pdf.length === 0) {
    throw new Error("Invalid PDF attachment");
  }

  // Prepare Document Information
  const customerName = safeText(
    invoice.clientInfo.name,
    "Customer",
  );

  const businessName = safeText(
    invoice.businessInfo.businessName,
    "Business",
  );

  const documentLabel = safeText(
    invoice.documentLabel,
    "Invoice",
  );

  const invoiceNumber = safeText(invoice.invoiceNumber);

  if (!invoiceNumber) {
    throw new Error("Invoice number is required");
  }

  // Prepare Attachment Filename
  const fileName =
    invoiceNumber.replace(/[^a-zA-Z0-9_-]/g, "_") + ".pdf";

  // Prepare Email Subject
  const subject =
    `${documentLabel} ${invoiceNumber} - ${businessName}`;

  // Prepare Email Message
  const text = `Dear ${customerName},

Please find attached your ${documentLabel.toLowerCase()} ${invoiceNumber}.

Thank you for your business.

Regards,
${businessName}`;

  // Send Document by Email
  return transporter.sendMail({
    from: {
      name: businessName,
      address: process.env.SMTP_USER,
    },
    to: {
      name: customerName,
      address: email,
    },
    subject,
    text,
    attachments: [
      {
        filename: fileName,
        content: pdf,
        contentType: "application/pdf",
      },
    ],
  });
}

// Export Email Service
module.exports = {
  sendInvoiceEmail,
};