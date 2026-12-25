// Imports
const transporter = require("../config/mailer");
const welcomeEmail = require("../templates/welcomeEmail");

// Send Welcome Email to Newly Registered User
async function sendWelcomeEmail(user) {
  try {
    const name = user.name;
    const email = user.email;

    // Generate Welcome Email Template
    const html = welcomeEmail(name);

    // Send Email
    await transporter.sendMail({
      from: {
        name: "BillQuick Team",
        address: process.env.SMTP_USER,
      },

      to: email,

      replyTo: process.env.SUPPORT_EMAIL,

      subject: "Welcome to BillQuick! Simplify Your Business",

      text: `Hello ${name},

Thank you for joining the BillQuick community!

We're excited to be a part of your business journey.

Our goal is to simplify your everyday business management
and give you more time to focus on growing your business.

Warm regards,
The BillQuick Team
Snapz Foundation
`,

      html: html,
    });

    console.log("Welcome email submitted successfully");

    return true;
  } catch (error) {
    console.error("Welcome Email Error:", error.code ?? error.name);

    return false;
  }
}

module.exports = sendWelcomeEmail;
