import { useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { motion, useInView, useReducedMotion } from "motion/react";
import { FiMail } from "react-icons/fi";
import { SiGoogleplay } from "react-icons/si";

import ContactSupportModal from "../../features/settings/components/ContactSupportModal";
import "../styles/Footer.css";

const SUPPORT_EMAIL = "snapz.foundation@gmail.com";

const PLAY_STORE_URL =
  "https://play.google.com/store/apps/details?id=com.picsyapps.billquick&pcampaignid=web_share";

const APP_VERSION = import.meta.env.VITE_APP_VERSION ?? "—";

const quickLinks = [
  { name: "Home", path: "/" },
  { name: "Invoices", path: "/invoices" },
  { name: "Clients", path: "/clients" },
  { name: "Products & Services", path: "/items" },
  { name: "Settings", path: "/settings" },
];

function FooterContent({ user, token }) {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const currentYear = new Date().getFullYear();

  const [showSupport, setShowSupport] = useState(false);
  const [supportError, setSupportError] = useState("");

  // Footer Animation
  const footerRef = useRef(null);

  const footerInView = useInView(footerRef, {
    once: false,
    amount: 0.15,
  });

  const footerVisible = reduceMotion || footerInView;

  // Open Contact Support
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

  // Close Contact Support
  function handleCloseSupport() {
    setShowSupport(false);
    setSupportError("");
  }

  return (
    <>
      <div ref={footerRef} className="footer-reveal-wrapper">
        <motion.footer
          className="billquick-footer"
          initial={{
            opacity: reduceMotion ? 1 : 0,
            y: reduceMotion ? 0 : 40,
            filter: reduceMotion ? "blur(0px)" : "blur(10px)",
          }}
          animate={{
            opacity: footerVisible ? 1 : 0,
            y: footerVisible ? 0 : 40,
            filter: footerVisible ? "blur(0px)" : "blur(10px)",
          }}
          transition={{
            duration: reduceMotion ? 0 : 0.9,
            ease: [0.22, 1, 0.36, 1],
          }}
        >
          <div className="footer-container">
            <div className="footer-main">
              {/* Brand Information */}
              <section className="footer-brand">
                <Link to="/" className="footer-brand-name">
                  BillQuick
                </Link>

                <p className="footer-tagline">
                  Simplify billing. Focus on your business.
                </p>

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

                  <div className="footer-download-text">
                    <span>Download on</span>
                    <strong>Google Play</strong>
                  </div>
                </a>
              </section>

              {/* Quick Links */}
              <nav
                className="footer-section"
                aria-label="Footer quick links"
              >
                <h3>Quick Links</h3>

                <ul className="footer-links">
                  {quickLinks.map((link) => (
                    <li key={link.path}>
                      <Link to={link.path}>
                        {link.name}
                      </Link>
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
                      Contact Support
                    </button>
                  </li>
                </ul>

                <button
                  type="button"
                  className="footer-email"
                  onClick={handleContactSupport}
                >
                  <FiMail size={16} aria-hidden="true" />
                  <span>{SUPPORT_EMAIL}</span>
                </button>
              </section>
            </div>

            {supportError && (
              <p className="footer-support-error" role="alert">
                {supportError}
              </p>
            )}

            {/* Copyright and Version */}
            <div className="footer-bottom">
              <p className="footer-copyright">
                © {currentYear} BillQuick. All rights reserved.
              </p>

              <span className="footer-version">
                Version {APP_VERSION}
              </span>
            </div>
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

// Reset Footer State on Navigation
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