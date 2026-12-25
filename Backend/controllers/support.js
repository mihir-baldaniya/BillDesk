const User = require("../models/User");
const Details = require("../models/Details");

const transporter = require("../config/mailer");
const supportEmailTemplate = require("../templates/supportEmail");

// POST - Send Support Email
async function handleSupportSend(req, resp) {
  try {
    const userId = req.user.id;

    const { message, requestType = "Privacy Policy Inquiry" } = req.body ?? {};

    // Validate Message
    if (typeof message !== "string") {
      return resp.status(400).json({
        status: false,
        message: "Support message is required",
      });
    }

    const supportMessage = message.trim();

    if (supportMessage === "") {
      return resp.status(400).json({
        status: false,
        message: "Please enter your message",
      });
    }

    if (supportMessage.length > 2000) {
      return resp.status(400).json({
        status: false,
        message: "Message cannot exceed 2000 characters",
      });
    }

    // Validate Request Type
    const requestTypes = ["Privacy Policy Inquiry", "General Support"];

    if (requestTypes.includes(requestType) === false) {
      return resp.status(400).json({
        status: false,
        message: "Invalid request type",
      });
    }

    // Get Logged-in User Information
    const user = await User.findById(userId).select("name email isActive");

    if (user === null) {
      return resp.status(404).json({
        status: false,
        message: "User not found",
      });
    }

    if (user.isActive === false) {
      return resp.status(403).json({
        status: false,
        message: "Your account is inactive",
      });
    }

    // Get Business Name
    const business = await Details.findOne({ userId }).select("businessName");

    const businessName = business?.businessName ?? "";

    // Generate Professional HTML Email
    const html = supportEmailTemplate({
      name: user.name,
      email: user.email,
      businessName,
      message: supportMessage,
      requestType,
    });

    // Send Email to Management Team
    await transporter.sendMail({
      from: {
        name: "BillQuick Support",
        address: process.env.SMTP_USER,
      },

      to: process.env.SUPPORT_EMAIL,

      replyTo: {
        name: user.name,
        address: user.email,
      },

      subject: `BillQuick | New ${requestType}`,

      text: `
New ${requestType}

Name: ${user.name}
Email: ${user.email}
Business Name: ${businessName}

Message:
${supportMessage}
      `,

      html,
    });

    return resp.status(200).json({
      status: true,
      message: "Your support request has been sent successfully",
    });
  } catch (error) {
    console.error("Support Email Error:", error.code || error.name);

    return resp.status(500).json({
      status: false,
      message: "Unable to send support request. Please try again.",
    });
  }
}

module.exports = {
  handleSupportSend,
};
