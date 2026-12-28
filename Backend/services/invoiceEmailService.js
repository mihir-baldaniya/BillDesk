// Imports
const transporter = require("../config/mailer");

// Send Invoice PDF by Email
async function sendInvoiceEmail(invoice, pdf) {
  const customerName = invoice.clientInfo.name ?? "Customer";
  const businessName = invoice.businessInfo.businessName;
  const invoiceNumber = invoice.invoiceNumber;

  return transporter.sendMail({
    from: process.env.SMTP_USER,
    to: invoice.clientInfo.email,
    subject: `Invoice ${invoiceNumber} - ${businessName}`,
    text: `Dear ${customerName},

Please find attached your invoice ${invoiceNumber}.

Thank you for your business.

Regards,
${businessName}`,
    attachments: [
      {
        filename: `${invoiceNumber}.pdf`,
        content: Buffer.from(pdf),
        contentType: "application/pdf",
      },
    ],
  });
}

// Export Email Service
module.exports = { sendInvoiceEmail };
