// Imports
import { useEffect, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { useReducedMotion } from "motion/react";
import { FiArrowLeft, FiShield, FiMail, FiArrowUpRight } from "react-icons/fi";
import Lenis from "lenis";

// Components
import ContactSupportModal from "../components/ContactSupportModal";
import PageTransition from "../../../shared/components/PageTransition";

// Styles
import "lenis/dist/lenis.css";
import "../styles/PrivacyPolicyPage.css";

// Support Information
// Application Information
const SUPPORT_EMAIL = import.meta.env.VITE_SUPPORT_EMAIL;
const POLICY_REVISION_DATE = import.meta.env.VITE_POLICY_REVISION_DATE;
function PrivacyPolicyPage() {
  const navigate = useNavigate();
  const { user, token } = useOutletContext() ?? {};

  const reduceMotion = useReducedMotion();

  // Contact Support State
  const [showSupport, setShowSupport] = useState(false);
  const [supportError, setSupportError] = useState("");

  // Smooth Page Scrolling
  useEffect(() => {
    if (reduceMotion || showSupport) {
      return;
    }

    const lenis = new Lenis({
      autoRaf: true,
      smoothWheel: true,
      lerp: 0.075,
      wheelMultiplier: 0.7,
      syncTouch: false,

      prevent: (node) => Boolean(node.closest(".modal, [data-lenis-prevent]")),
    });

    return () => {
      lenis.destroy();
    };
  }, [reduceMotion, showSupport]);

  // Return to Settings
  function handleBack() {
    navigate("/settings");
  }

  // Verify Login and Open Support
  function handleContactSupport() {
    setSupportError("");

    if (!token) {
      navigate("/login");
      return;
    }

    if (!user) {
      setSupportError("Your profile is unavailable. Please try again.");

      return;
    }

    setShowSupport(true);
  }

  // Close Support Modal
  function handleCloseSupport() {
    setShowSupport(false);
    setSupportError("");
  }

  // Frontend UI
  return (
    <>
      <PageTransition>
        <main className="privacy-page">
          <div className="privacy-container">
            {/* Page Heading */}
            <div className="privacy-page-header">
              <button
                type="button"
                className="privacy-back-btn"
                onClick={handleBack}
                aria-label="Back to settings"
              >
                <FiArrowLeft size={20} aria-hidden="true" />
              </button>

              <div className="privacy-heading">
                <h1>Privacy Policy</h1>

                <p>Understand how BillQuick handles your information.</p>
              </div>
            </div>

            {/* Privacy Policy Document */}
            <article className="privacy-card">
              <header className="privacy-card-header">
                <div className="privacy-header-icon">
                  <FiShield size={26} aria-hidden="true" />
                </div>

                <div className="privacy-document-heading">
                  <h2>Privacy Policy for BillQuick</h2>

                  <span className="privacy-updated">
                    Draft revised:{" "}
                    <time dateTime="2026-12-23">{POLICY_REVISION_DATE}</time>
                  </span>
                </div>
              </header>

              {/* Introduction */}
              <div className="privacy-introduction">
                <p>
                  BillQuick ("the App") is a professional invoice generator
                  developed by PicsyApps ("we", "us", "our"). This Privacy
                  Policy explains what information the App collects, how it is
                  used, and the choices available to you.
                </p>
              </div>

              {/* Data Collection */}
              <section className="privacy-section">
                <h3>1. Data You Enter Into the App</h3>

                <p>
                  BillQuick allows you to create an account and manage your
                  business information, clients, products, services, invoices
                  and expenses.
                </p>

                <p>
                  Your application data is stored in a server-side database and
                  associated with your account, allowing you to access your
                  saved information when you sign in again.
                </p>

                <p>
                  We use this information to provide authentication, invoice
                  management and other business management features.
                </p>
              </section>

              {/* Business Images */}
              <section className="privacy-section">
                <h3>2. Business Logo and Photos</h3>

                <p>
                  BillQuick allows you to upload business logos, signatures and
                  product images.
                </p>

                <p>
                  The App accesses the files you choose to upload through your
                  device's file picker. Uploaded images are stored using
                  Cloudinary to support image management and display.
                </p>
              </section>

              {/* Advertising */}
              <section className="privacy-section">
                <h3>3. Advertising</h3>

                <p>
                  Advertising may be introduced for free-tier users in future
                  versions of BillQuick.
                </p>

                <p>
                  If advertising services are introduced, this policy will be
                  updated to explain the advertising providers, information they
                  collect and available privacy controls.
                </p>

                <p>
                  Information about Google's advertising practices is available
                  in the{" "}
                  <a
                    href="https://policies.google.com/technologies/ads"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Google Advertising Policy
                    <FiArrowUpRight size={13} aria-hidden="true" />
                  </a>
                  .
                </p>
              </section>

              {/* Subscriptions and Payments */}
              <section className="privacy-section">
                <h3>4. Subscriptions and Payments</h3>

                <p>
                  BillQuick plans to offer premium features through its Pro
                  subscription.
                </p>

                <p>
                  When subscription payments become available, this policy will
                  explain the payment provider and how payment-related
                  information is handled.
                </p>
              </section>

              {/* Authentication and Security */}
              <section className="privacy-section">
                <h3>5. Account Information and Data Security</h3>

                <p>
                  BillQuick supports account authentication using email and
                  password or Google login.
                </p>

                <ul>
                  <li>
                    Passwords for email-based accounts are stored in hashed
                    format.
                  </li>

                  <li>
                    Authentication tokens are used to manage authenticated
                    application sessions.
                  </li>

                  <li>
                    Selected sensitive business and client information is stored
                    in encrypted format.
                  </li>

                  <li>
                    Business records are associated with their respective user
                    accounts.
                  </li>
                </ul>

                <p>
                  Third-party services used for authentication, image storage
                  and application hosting may process information needed to
                  provide their services.
                </p>
              </section>

              {/* Data Deletion */}
              <section className="privacy-section">
                <h3>6. Data Deletion</h3>

                <p>
                  You can delete supported business records, including clients,
                  products and expenses, from within the App.
                </p>

                <p>
                  Logging out, clearing your browser data or uninstalling the
                  application does not automatically delete information stored
                  in your account.
                </p>

                <p>
                  For account deletion or other data deletion requests, you may
                  contact us using the email address listed below.
                </p>
              </section>

              {/* Children's Privacy */}
              <section className="privacy-section">
                <h3>7. Children's Privacy</h3>

                <p>
                  BillQuick is intended for business use and is not directed at
                  children under the age of 13.
                </p>
              </section>

              {/* Policy Changes */}
              <section className="privacy-section">
                <h3>8. Changes to This Policy</h3>

                <p>
                  We may update this Privacy Policy from time to time. Changes
                  will be posted on this page along with an updated revision
                  date.
                </p>
              </section>

              {/* Contact Information */}
              <section className="privacy-section privacy-contact">
                <h3>9. Contact Us</h3>

                <p>
                  If you have questions about this Privacy Policy or how your
                  information is handled, please contact us.
                </p>

                <button
                  type="button"
                  className="privacy-email-link"
                  onClick={handleContactSupport}
                >
                  <FiMail size={17} aria-hidden="true" />

                  <span>{SUPPORT_EMAIL}</span>

                  <FiArrowUpRight
                    size={15}
                    className="privacy-email-arrow"
                    aria-hidden="true"
                  />
                </button>

                {supportError && (
                  <p className="privacy-support-error" role="alert">
                    {supportError}
                  </p>
                )}
              </section>
            </article>
          </div>
        </main>
      </PageTransition>

      {/* Contact Support Modal */}
      {showSupport && user && token && (
        <ContactSupportModal
          show={showSupport}
          user={user}
          token={token}
          onClose={handleCloseSupport}
          initialRequestType="Privacy Policy Inquiry"
        />
      )}
    </>
  );
}

export default PrivacyPolicyPage;
