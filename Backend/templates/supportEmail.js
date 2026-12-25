// Escape User Data Before Adding to HTML
function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

// Generate Support Email Template
function supportEmailTemplate({
  name,
  email,
  businessName,
  message,
  requestType = "Privacy Policy Inquiry",
}) {
  // Prepare Safe User Information
  const userName = escapeHtml(name);
  const userEmail = escapeHtml(email);
  const type = escapeHtml(requestType);

  let business = "Not provided";

  if (businessName) {
    business = escapeHtml(businessName);
  }

  // Preserve Message Line Breaks
  const userMessage = escapeHtml(message).replace(
    /\r\n|\r|\n/g,
    "<br>",
  );

  // Format Request Date and Time
  const date = new Intl.DateTimeFormat("en-IN", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(new Date());

  // Generate Reply Email Link
  const replyEmail = encodeURIComponent(email).replace("%40", "@");

  const replySubject = encodeURIComponent(
    "Re: BillQuick | " + requestType,
  );

  const replyUrl = `mailto:${replyEmail}?subject=${replySubject}`;

  // HTML Email Design
  return `
<!DOCTYPE html>
<html lang="en">

<head>
  <meta charset="UTF-8" />

  <meta
    name="viewport"
    content="width=device-width, initial-scale=1.0"
  />

  <title>BillQuick Support</title>
</head>

<body
  style="
    margin: 0;
    padding: 0;
    background-color: #edf5fa;
    font-family: Arial, sans-serif;
    color: #101b36;
  "
>

  <!-- Email Layout -->
  <table
    role="presentation"
    width="100%"
    cellspacing="0"
    cellpadding="0"
    style="background-color: #edf5fa;"
  >
    <tr>
      <td align="center" style="padding: 24px 12px;">

        <!-- Main Email Card -->
        <table
          role="presentation"
          width="100%"
          cellspacing="0"
          cellpadding="0"
          style="
            max-width: 600px;
            background-color: #ffffff;
            border: 1px solid #d6e4ee;
            border-radius: 24px;
          "
        >

          <!-- Brand Header -->
          <tr>
            <td
              align="center"
              style="
                padding: 30px 20px;
                background-color: #39758f;
                border-radius: 24px 24px 0 0;
              "
            >
              <h1
                style="
                  margin: 0;
                  color: #ffffff;
                  font-size: 30px;
                  font-weight: 700;
                "
              >
                BillQuick
              </h1>

              <p
                style="
                  margin: 8px 0 0;
                  color: #e5eff7;
                  font-size: 13px;
                "
              >
                Business invoicing made simple.
              </p>
            </td>
          </tr>

          <!-- Email Content -->
          <tr>
            <td style="padding: 28px 22px;">

              <!-- Request Heading -->
              <table
                role="presentation"
                width="100%"
                cellspacing="0"
                cellpadding="0"
                style="
                  background-color: #edf5fa;
                  border-radius: 18px;
                "
              >
                <tr>
                  <td style="padding: 22px;">

                    <span
                      style="
                        color: #39758f;
                        font-size: 12px;
                        font-weight: 600;
                      "
                    >
                      CUSTOMER SUPPORT
                    </span>

                    <h2
                      style="
                        margin: 10px 0;
                        color: #101b36;
                        font-size: 23px;
                      "
                    >
                      New ${type}
                    </h2>

                    <p
                      style="
                        margin: 0;
                        color: #718096;
                        font-size: 13px;
                        line-height: 1.7;
                      "
                    >
                      A BillQuick user has submitted a new
                      support request.
                    </p>

                  </td>
                </tr>
              </table>

              <!-- User Information Heading -->
              <h3
                style="
                  margin: 28px 0 14px;
                  font-size: 17px;
                  color: #101b36;
                "
              >
                User Information
              </h3>

              <!-- User Information Table -->
              <table
                width="100%"
                cellspacing="0"
                cellpadding="0"
                style="
                  border: 1px solid #d6e4ee;
                  border-radius: 16px;
                  font-size: 13px;
                  line-height: 1.6;
                "
              >

                <!-- User Name -->
                <tr>
                  <td
                    style="
                      padding: 14px;
                      color: #718096;
                      border-bottom: 1px solid #e8eef4;
                    "
                  >
                    Full Name
                  </td>

                  <td
                    align="right"
                    style="
                      padding: 14px;
                      color: #101b36;
                      font-weight: 600;
                      border-bottom: 1px solid #e8eef4;
                      word-break: break-word;
                    "
                  >
                    ${userName}
                  </td>
                </tr>

                <!-- Email Address -->
                <tr>
                  <td
                    style="
                      padding: 14px;
                      color: #718096;
                      border-bottom: 1px solid #e8eef4;
                    "
                  >
                    Email Address
                  </td>

                  <td
                    align="right"
                    style="
                      padding: 14px;
                      color: #39758f;
                      font-weight: 600;
                      border-bottom: 1px solid #e8eef4;
                      word-break: break-word;
                    "
                  >
                    ${userEmail}
                  </td>
                </tr>

                <!-- Business Name -->
                <tr>
                  <td
                    style="
                      padding: 14px;
                      color: #718096;
                      border-bottom: 1px solid #e8eef4;
                    "
                  >
                    Business Name
                  </td>

                  <td
                    align="right"
                    style="
                      padding: 14px;
                      color: #101b36;
                      font-weight: 600;
                      border-bottom: 1px solid #e8eef4;
                      word-break: break-word;
                    "
                  >
                    ${business}
                  </td>
                </tr>

                <!-- Request Type -->
                <tr>
                  <td
                    style="
                      padding: 14px;
                      color: #718096;
                      border-bottom: 1px solid #e8eef4;
                    "
                  >
                    Request Type
                  </td>

                  <td
                    align="right"
                    style="
                      padding: 14px;
                      color: #101b36;
                      font-weight: 600;
                      border-bottom: 1px solid #e8eef4;
                      word-break: break-word;
                    "
                  >
                    ${type}
                  </td>
                </tr>

                <!-- Request Date -->
                <tr>
                  <td
                    style="
                      padding: 14px;
                      color: #718096;
                    "
                  >
                    Submitted On
                  </td>

                  <td
                    align="right"
                    style="
                      padding: 14px;
                      color: #101b36;
                      font-weight: 600;
                    "
                  >
                    ${date}
                  </td>
                </tr>

              </table>

              <!-- User Message Heading -->
              <h3
                style="
                  margin: 28px 0 14px;
                  color: #101b36;
                  font-size: 17px;
                "
              >
                User Message
              </h3>

              <!-- User Message -->
              <table
                role="presentation"
                width="100%"
                cellspacing="0"
                cellpadding="0"
                style="
                  background-color: #f5f8fb;
                  border: 1px solid #e8eef4;
                  border-radius: 16px;
                "
              >
                <tr>
                  <td
                    style="
                      padding: 20px;
                      font-size: 14px;
                      color: #526176;
                      line-height: 1.8;
                      word-break: break-word;
                    "
                  >
                    ${userMessage}
                  </td>
                </tr>
              </table>

              <!-- Reply Button -->
              <table
                role="presentation"
                width="100%"
                cellspacing="0"
                cellpadding="0"
              >
                <tr>
                  <td
                    align="center"
                    style="padding: 28px 0;"
                  >
                    <a
                      href="${escapeHtml(replyUrl)}"
                      style="
                        display: inline-block;
                        padding: 14px 30px;
                        color: #ffffff;
                        background-color: #39758f;
                        border-radius: 30px;
                        font-size: 14px;
                        font-weight: 600;
                        text-decoration: none;
                      "
                    >
                      Reply to User
                    </a>
                  </td>
                </tr>
              </table>

              <!-- Email Notice -->
              <p
                style="
                  margin: 0;
                  padding-top: 18px;
                  border-top: 1px solid #e8eef4;
                  color: #718096;
                  text-align: center;
                  font-size: 12px;
                  line-height: 1.7;
                "
              >
                This email was automatically generated by the
                BillQuick Support System.
              </p>

            </td>
          </tr>

          <!-- Email Footer -->
          <tr>
            <td
              align="center"
              style="
                padding: 26px 20px;
                background-color: #edf5fa;
                border-radius: 0 0 24px 24px;
              "
            >
              <h3
                style="
                  margin: 0 0 8px;
                  color: #39758f;
                  font-size: 20px;
                "
              >
                BillQuick
              </h3>

              <p
                style="
                  margin: 0 0 12px;
                  color: #718096;
                  font-size: 12px;
                "
              >
                Smart invoicing. Effortless management.
              </p>

              <a
                href="mailto:snapz.foundation@gmail.com"
                style="
                  color: #39758f;
                  font-size: 12px;
                  text-decoration: none;
                "
              >
                snapz.foundation@gmail.com
              </a>

              <p
                style="
                  margin: 12px 0 0;
                  color: #718096;
                  font-size: 11px;
                "
              >
                &copy; ${new Date().getFullYear()} BillQuick.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>

</body>
</html>
  `;
}

module.exports = supportEmailTemplate;