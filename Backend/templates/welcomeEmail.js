// Convert Dynamic Text into Safe HTML
function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

// Welcome Email Template
function welcomeEmail(name) {
  const userName = escapeHtml(name);
  const year = new Date().getFullYear();

  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Welcome to BillQuick</title>
    </head>

    <body style="
      margin: 0;
      padding: 0;
      background-color: #edf5fa;
      font-family: Arial, sans-serif;
      color: #101b36;
    ">

      <!-- Email Container -->
      <table
        role="presentation"
        width="100%"
        cellpadding="0"
        cellspacing="0"
        style="background-color: #edf5fa;"
      >
        <tr>
          <td align="center" style="padding: 30px 15px;">

            <!-- Email Card -->
            <table
              role="presentation"
              width="100%"
              cellpadding="0"
              cellspacing="0"
              style="
                max-width: 600px;
                background-color: #ffffff;
                border: 1px solid #d6e4ee;
                border-radius: 24px;
              "
            >

              <!-- Email Header -->
              <tr>
                <td style="
                  padding: 35px 25px;
                  background-color: #39758f;
                  border-radius: 23px 23px 0 0;
                  text-align: center;
                ">

                  <h1 style="
                    margin: 0;
                    color: #ffffff;
                    font-size: 36px;
                    font-weight: 700;
                  ">
                    BillQuick
                  </h1>

                  <p style="
                    margin: 10px 0 0;
                    color: #e5eff6;
                    font-size: 14px;
                  ">
                    Simplify Your Business.
                  </p>

                </td>
              </tr>

              <!-- Welcome Section -->
              <tr>
                <td style="
                  padding: 35px 28px 20px;
                  text-align: center;
                ">

                  <span style="
                    color: #39758f;
                    font-size: 12px;
                    font-weight: 600;
                    letter-spacing: 2px;
                  ">
                    WELCOME TO BILLQUICK
                  </span>

                  <h2 style="
                    margin: 15px 0 12px;
                    color: #101b36;
                    font-size: 28px;
                    font-weight: 700;
                    line-height: 1.4;
                  ">
                    Your Business Journey Starts Here.
                  </h2>

                  <p style="
                    margin: 0;
                    color: #718096;
                    font-size: 14px;
                    line-height: 1.8;
                  ">
                    A smarter and simpler way to manage your business.
                  </p>

                </td>
              </tr>

              <!-- Welcome Message -->
              <tr>
                <td style="padding: 15px 28px 28px;">

                  <p style="
                    margin: 0 0 18px;
                    color: #101b36;
                    font-size: 16px;
                    font-weight: 600;
                  ">
                    Hello ${userName},
                  </p>

                  <p style="
                    margin: 0 0 18px;
                    color: #52647b;
                    font-size: 14px;
                    line-height: 1.8;
                  ">
                    Thank you for joining the BillQuick community!
                    We're excited to be a part of your business journey.
                  </p>

                  <p style="
                    margin: 0 0 25px;
                    color: #52647b;
                    font-size: 14px;
                    line-height: 1.8;
                  ">
                    At BillQuick, our goal is to simplify your everyday
                    business management, reduce paperwork, and give you
                    more time to focus on what matters most — growing
                    your business.
                  </p>

                  <!-- Feature Section -->
                  <table
                    role="presentation"
                    width="100%"
                    cellpadding="0"
                    cellspacing="0"
                    style="
                      background-color: #edf5fa;
                      border: 1px solid #d6e4ee;
                      border-radius: 18px;
                    "
                  >
                    <tr>
                      <td style="padding: 24px 20px;">

                        <h3 style="
                          margin: 0 0 22px;
                          color: #39758f;
                          font-size: 18px;
                          font-weight: 600;
                        ">
                          Get Started with BillQuick
                        </h3>

                        <!-- Business Profile -->
                        <p style="
                          margin: 0 0 6px;
                          color: #101b36;
                          font-size: 14px;
                          font-weight: 600;
                        ">
                          Set Up Your Business Profile
                        </p>

                        <p style="
                          margin: 0 0 18px;
                          color: #52647b;
                          font-size: 13px;
                          line-height: 1.7;
                        ">
                          Personalize your account with your business
                          information, logo and preferences.
                        </p>

                        <!-- Client Management -->
                        <p style="
                          margin: 0 0 6px;
                          color: #101b36;
                          font-size: 14px;
                          font-weight: 600;
                        ">
                          Manage Your Clients
                        </p>

                        <p style="
                          margin: 0 0 18px;
                          color: #52647b;
                          font-size: 13px;
                          line-height: 1.7;
                        ">
                          Keep all your customer information organized
                          in one place.
                        </p>

                        <!-- Products and Services -->
                        <p style="
                          margin: 0 0 6px;
                          color: #101b36;
                          font-size: 14px;
                          font-weight: 600;
                        ">
                          Organize Products &amp; Services
                        </p>

                        <p style="
                          margin: 0 0 18px;
                          color: #52647b;
                          font-size: 13px;
                          line-height: 1.7;
                        ">
                          Save your products, services and pricing
                          information for easier billing.
                        </p>

                        <!-- Expense Management -->
                        <p style="
                          margin: 0 0 6px;
                          color: #101b36;
                          font-size: 14px;
                          font-weight: 600;
                        ">
                          Track Your Business Expenses
                        </p>

                        <p style="
                          margin: 0;
                          color: #52647b;
                          font-size: 13px;
                          line-height: 1.7;
                        ">
                          Stay organized by keeping track of your
                          everyday business expenses.
                        </p>

                      </td>
                    </tr>
                  </table>

                  <!-- Brand Message -->
                  <table
                    role="presentation"
                    width="100%"
                    cellpadding="0"
                    cellspacing="0"
                    style="
                      margin-top: 24px;
                      background-color: #39758f;
                      border-radius: 16px;
                    "
                  >
                    <tr>
                      <td style="
                        padding: 25px 20px;
                        text-align: center;
                      ">

                        <h3 style="
                          margin: 0 0 10px;
                          color: #ffffff;
                          font-size: 20px;
                          font-weight: 600;
                        ">
                          Focus on Your Business.
                        </h3>

                        <p style="
                          margin: 0;
                          color: #e5eff6;
                          font-size: 14px;
                          line-height: 1.7;
                        ">
                          Let BillQuick simplify your everyday
                          business management.
                        </p>

                      </td>
                    </tr>
                  </table>

                  <!-- Closing Message -->
                  <p style="
                    margin: 25px 0;
                    color: #52647b;
                    font-size: 14px;
                    line-height: 1.8;
                  ">
                    We're here to support you along the way.
                    Thank you for choosing BillQuick, and we look
                    forward to being a part of your success.
                  </p>

                  <!-- Team Signature -->
                  <p style="
                    margin: 0 0 6px;
                    color: #52647b;
                    font-size: 14px;
                  ">
                    Warm regards,
                  </p>

                  <p style="
                    margin: 0 0 5px;
                    color: #101b36;
                    font-size: 16px;
                    font-weight: 600;
                  ">
                    The BillQuick Team
                  </p>

                  <p style="
                    margin: 0;
                    color: #39758f;
                    font-size: 13px;
                  ">
                    Snapz Foundation
                  </p>

                </td>
              </tr>

              <!-- Email Footer -->
              <tr>
                <td style="
                  padding: 25px 20px;
                  background-color: #f5f8fb;
                  border-top: 1px solid #d6e4ee;
                  border-radius: 0 0 23px 23px;
                  text-align: center;
                ">

                  <p style="
                    margin: 0 0 8px;
                    color: #101b36;
                    font-size: 14px;
                    font-weight: 600;
                  ">
                    Need Assistance?
                  </p>

                  <a
                    href="mailto:snapz.foundation@gmail.com"
                    style="
                      color: #39758f;
                      font-size: 13px;
                      text-decoration: none;
                    "
                  >
                    snapz.foundation@gmail.com
                  </a>

                  <p style="
                    margin: 18px 0 8px;
                    color: #718096;
                    font-size: 11px;
                    line-height: 1.6;
                  ">
                    You are receiving this email because you
                    created a BillQuick account.
                  </p>

                  <p style="
                    margin: 0;
                    color: #718096;
                    font-size: 11px;
                  ">
                    © ${year} BillQuick. All rights reserved.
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

module.exports = welcomeEmail;