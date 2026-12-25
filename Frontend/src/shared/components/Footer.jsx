// Imports
import { useRef, useState } from "react";
import {
  Link,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  motion,
  useInView,
  useReducedMotion,
} from "motion/react";
import { FiMail, FiArrowUpRight } from "react-icons/fi";
import { SiGoogleplay } from "react-icons/si";

// Components
import ContactSupportModal from "../../features/settings/components/ContactSupportModal";

// Styles
import "../styles/Footer.css";

// Application Information
const SUPPORT_EMAIL = "snapz.foundation@gmail.com";

const PLAY_STORE_URL =
  "https://play.google.com/store/apps/details?id=com.picsyapps.billquick&pcampaignid=web_share";

const APP_VERSION = import.meta.env.VITE_APP_VERSION ?? "—";

// Quick Navigation Links
const quickLinks = [
  { name: "Home", path: "/", available: true },
  { name: "Invoices", path: "/invoices", available: false },
  { name: "Clients", path: "/clients", available: true },
  { name: "Products & Services", path: "/items", available: true },
  { name: "Settings", path: "/settings", available: true },
];

// Full Footer Animation
const footerAnimation = {
  hidden: {
    y: 50,
    opacity: 0,
    filter: "blur(8px)",
  },
  visible: {
    y: 0,
    opacity: 1,
    filter: "blur(0px)",
  },
};

// Large Typography Animation
const wordmarkAnimation = {
  hidden: {
    y: "100%",
    opacity: 0,
    filter: "blur(18px)",
  },
  visible: {
    y: "8%",
    opacity: 1,
    filter: "blur(0px)",
  },
};

// Footer Content
function FooterContent({ user, token }) {
  const navigate = useNavigate();
  const currentYear = new Date().getFullYear();
  const reducedMotion = useReducedMotion();

  // Contact Support States
  const [showSupport, setShowSupport] = useState(false);
  const [supportError, setSupportError] = useState("");

  // Animation References
  const footerRef = useRef(null);
  const wordmarkRef = useRef(null);

  // Detect Footer Visibility
  const footerInView = useInView(footerRef, {
    once: false,
    amount: 0.15,
  });

  // Detect Typography Visibility
  const wordmarkInView = useInView(wordmarkRef, {
    once: false,
    amount: 0.15,
  });

  // Animation States
  const footerState =
    reducedMotion || footerInView ? "visible" : "hidden";

  const wordmarkState =
    reducedMotion || wordmarkInView ? "visible" : "hidden";

  // Verify Login and Open Support Form
  function handleContactSupport() {
    setSupportError("");

    if (!token) {
      navigate("/login");
      return;
    }

    if (!user) {
      setSupportError("Unable to load your profile. Please try again.");
      return;
    }

    setShowSupport(true);
  }

  // Close Support Form
  function handleCloseSupport() {
    setShowSupport(false);
    setSupportError("");
  }

  return (
    <>
      {/* Footer Reveal Container */}
      <div
        ref={footerRef}
        className="footer-reveal-wrapper"
      >
        <motion.footer
          className="billquick-footer"
          variants={footerAnimation}
          initial={reducedMotion ? false : "hidden"}
          animate={footerState}
          transition={{
            duration: reducedMotion
              ? 0
              : footerInView
                ? 0.7
                : 0.3,
            ease: [0.22, 1, 0.36, 1],
          }}
        >
          <div className="footer-container">
            {/* Main Footer Sections */}
            <div className="footer-main">
              {/* Brand Information */}
              <section className="footer-brand">
                <Link to="/" className="footer-brand-name">
                  BillQuick
                </Link>

                <p className="footer-tagline">
                  Simplify billing. Focus on your business.
                </p>
              </section>

              {/* Quick Navigation */}
              <nav
                className="footer-section"
                aria-label="Footer quick links"
              >
                <h3>Quick Links</h3>

                <ul className="footer-links">
                  {quickLinks.map((link) => (
                    <li key={link.path}>
                      {link.available ? (
                        <Link to={link.path}>
                          {link.name}
                        </Link>
                      ) : (
                        <span
                          className="footer-disabled-link"
                          aria-disabled="true"
                          title="Coming soon"
                        >
                          {link.name}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </nav>

              {/* Help and Support */}
              <section className="footer-section">
                <h3>Help & Support</h3>

                <ul className="footer-links">
                  <li>
                    <Link to="/settings/privacy-policy">
                      Privacy Policy
                    </Link>
                  </li>

                  <li>
                    <a
                      href={PLAY_STORE_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Rate BillQuick
                    </a>
                  </li>

                  <li>
                    <button
                      type="button"
                      className="footer-support-link"
                      onClick={handleContactSupport}
                    >
                      Connect to Support
                    </button>
                  </li>

                  <li className="footer-version">
                    Version {APP_VERSION}
                  </li>
                </ul>
              </section>
            </div>

            {/* Contact and Application Download */}
            <div className="footer-bottom">
              <div className="footer-contact">
                <button
                  type="button"
                  className="footer-contact-label footer-contact-trigger"
                  onClick={handleContactSupport}
                >
                  Get in touch
                </button>

                <button
                  type="button"
                  className="footer-email"
                  onClick={handleContactSupport}
                >
                  <FiMail size={17} aria-hidden="true" />

                  <span>{SUPPORT_EMAIL}</span>
                </button>
              </div>

              {/* Google Play Download */}
              <a
                href={PLAY_STORE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="footer-download-btn"
                aria-label="Download BillQuick on Google Play"
              >
                <SiGoogleplay
                  className="footer-play-icon"
                  aria-hidden="true"
                />

                <span>Google Play</span>

                <FiArrowUpRight
                  className="footer-download-arrow"
                  aria-hidden="true"
                />
              </a>
            </div>

            {/* Support Error */}
            {supportError && (
              <p
                className="footer-support-error"
                role="alert"
              >
                {supportError}
              </p>
            )}

            {/* Copyright */}
            <div className="footer-copyright">
              <p>
                © {currentYear} BillQuick. All rights reserved.
              </p>
            </div>
          </div>

          {/* Large Animated Brand Typography */}
          <div
            ref={wordmarkRef}
            className="footer-wordmark-wrapper"
            aria-hidden="true"
          >
            <motion.div
              className="footer-wordmark"
              variants={wordmarkAnimation}
              initial={reducedMotion ? false : "hidden"}
              animate={wordmarkState}
              transition={{
                duration: reducedMotion
                  ? 0
                  : wordmarkInView
                    ? 1.8
                    : 0.3,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              BillQuick
            </motion.div>
          </div>
        </motion.footer>
      </div>

      {/* Contact Support Modal */}
      {showSupport && user && token && (
        <ContactSupportModal
          show={showSupport}
          user={user}
          token={token}
          onClose={handleCloseSupport}
          initialRequestType="General Support"
        />
      )}
    </>
  );
}

// Reset Footer Animation on Page Navigation
function Footer({ user, token }) {
  const location = useLocation();

  return (
    <FooterContent
      key={location.pathname}
      user={user}
      token={token}
    />
  );
}

export default Footer;