// Imports
import { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { motion, useReducedMotion } from "motion/react";
import axios from "axios";
import Lenis from "lenis";

import {
  FiArrowLeft,
  FiArrowRight,
  FiGlobe,
  FiMessageSquare,
  FiPrinter,
  FiAlignLeft,
  FiCreditCard,
  FiHash,
  FiList,
  FiBriefcase,
  FiFileText,
  FiRefreshCw,
  FiDownload,
  FiDatabase,
  FiRotateCcw,
  FiSmartphone,
  FiStar,
  FiShare2,
  FiHeadphones,
  FiShield,
  FiChevronRight,
  FiAward,
  FiCheck,
  FiInfo,
} from "react-icons/fi";

// Components
import ContactSupportModal from "../components/ContactSupportModal";
import ShareAppModal from "../../dashboard/components/ShareAppModal";

// Styles
import "lenis/dist/lenis.css";
import "../styles/SettingsPage.css";

// Environment Variables
const API_URL = import.meta.env.VITE_API_URL;
const APP_VERSION = import.meta.env.VITE_APP_VERSION ?? "—";

const PLAY_STORE_URL =
  "https://play.google.com/store/apps/details?id=com.picsyapps.billquick&pcampaignid=web_share";

// Settings Configuration
const settingsSections = [
  {
    title: "Billing",
    items: [
      {
        title: "Country, Tax & Dates",
        description: "Manage country, currency, tax and date preferences.",
        icon: FiGlobe,
      },
      {
        title: "WhatsApp Messages",
        description: "Customize invoice sharing and reminder messages.",
        icon: FiMessageSquare,
      },
      {
        title: "Paper, PDF & Printer",
        description: "Manage paper sizes, PDF templates and printing.",
        icon: FiPrinter,
      },
      {
        title: "Header, Notes & Footer",
        description: "Customize your invoice information.",
        icon: FiAlignLeft,
      },
      {
        title: "Payment Methods",
        description: "Manage accepted payment methods.",
        icon: FiCreditCard,
      },
      {
        title: "Token Numbers",
        description: "Configure token numbers for your documents.",
        icon: FiHash,
      },
      {
        title: "Custom Fields",
        description: "Add additional information to your invoices.",
        icon: FiList,
      },
    ],
  },
  {
    title: "Business",
    items: [
      {
        title: "Business Profile",
        description: "Update your business details, logo and preferences.",
        icon: FiBriefcase,
        path: "/business-profile",
      },
      {
        title: "Expenses",
        description: "Manage and track your business expenses.",
        icon: FiFileText,
        path: "/settings/expenses",
      },
      {
        title: "Repeating Documents",
        description: "Create and manage recurring invoices.",
        icon: FiRefreshCw,
      },
    ],
  },
  {
    title: "Data Management",
    items: [
      {
        title: "Export GST Report",
        description: "Download your GST report for a selected period.",
        icon: FiDownload,
      },
      {
        title: "Export All Invoices",
        description: "Download a copy of all your invoices.",
        icon: FiFileText,
      },
      {
        title: "Backup Data",
        description: "Create a backup of your business data.",
        icon: FiDatabase,
      },
      {
        title: "Restore from Backup",
        description: "Restore your previously saved business data.",
        icon: FiRotateCcw,
      },
    ],
  },
  {
    title: "Help & Support",
    items: [
      {
        title: "Application Updates",
        description: `Current version ${APP_VERSION}`,
        icon: FiSmartphone,
      },
      {
        title: "Rate BillQuick",
        description: "Share your feedback and help us improve.",
        icon: FiStar,
        href: PLAY_STORE_URL,
      },
      {
        title: "Share BillQuick",
        description: "Share BillQuick with your friends.",
        icon: FiShare2,
        action: "shareApp",
      },
      {
        title: "Contact Support",
        description: "Get help from our support team.",
        icon: FiHeadphones,
        action: "contactSupport",
      },
      {
        title: "Privacy Policy",
        description: "Learn how we handle your data and privacy.",
        icon: FiShield,
        path: "/settings/privacy-policy",
      },
    ],
  },
];

// Pro Features
const proFeatures = [
  "Unlimited invoices",
  "Premium invoice templates",
  "Ad-free experience",
];

// Settings Row
function SettingsRow({ item, onAction }) {
  const Icon = item.icon;

  const available = Boolean(item.path || item.href || item.action);

  // Row Content
  const content = (
    <>
      <span className="settings-row-icon">
        <Icon aria-hidden="true" />
      </span>

      <span className="settings-row-content">
        <span className="settings-row-title">{item.title}</span>

        <span className="settings-row-description">{item.description}</span>

        {!available && (
          <span className="settings-coming-soon">Coming soon</span>
        )}
      </span>

      {available && <FiChevronRight aria-hidden="true" />}
    </>
  );

  // Internal Navigation
  if (item.path) {
    return (
      <>
        <Link to={item.path} className="settings-row">
          {content}
        </Link>
      </>
    );
  }

  // External Navigation
  if (item.href) {
    return (
      <>
        <a
          href={item.href}
          target="_blank"
          rel="noopener noreferrer"
          className="settings-row"
        >
          {content}
        </a>
      </>
    );
  }

  // Settings Action
  return (
    <>
      <button
        type="button"
        className="settings-row"
        disabled={!available}
        onClick={() => onAction(item.action)}
      >
        {content}
      </button>
    </>
  );
}

// Settings Page
function SettingsPage() {
  const { user, token, businessLogo } = useOutletContext();

  const reduceMotion = useReducedMotion();

  // Business Information
  const [details, setDetails] = useState({});
  const [languages, setLanguages] = useState([]);
  const [failedLogo, setFailedLogo] = useState("");

  // Page States
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);

  // Modal States
  const [showSupport, setShowSupport] = useState(false);
  const [showShare, setShowShare] = useState(false);

  // Smooth Page Scrolling
  useEffect(() => {
    if (reduceMotion || loading || showSupport || showShare) {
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
  }, [reduceMotion, loading, showSupport, showShare]);

  // Load Business Information
  useEffect(() => {
    const controller = new AbortController();

    async function loadSettings() {
      setLoading(true);
      setError("");

      try {
        const config = {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          signal: controller.signal,
        };

        const [detailsResponse, optionsResponse] = await Promise.all([
          axios.get(`${API_URL}/details/status`, config),
          axios.get(`${API_URL}/details/options`, config),
        ]);

        if (detailsResponse.data.status === false) {
          throw new Error(detailsResponse.data.message);
        }

        if (optionsResponse.data.status === false) {
          throw new Error(optionsResponse.data.message);
        }

        if (controller.signal.aborted) return;

        setDetails(detailsResponse.data.data ?? {});

        setLanguages(optionsResponse.data.data?.languages ?? []);
      } catch (error) {
        if (controller.signal.aborted) return;

        if (axios.isCancel(error)) return;

        const message =
          error.response?.data?.message ??
          error.message ??
          "Unable to load settings.";

        setError(message);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadSettings();

    return () => {
      controller.abort();
    };
  }, [token, refresh]);

  // Business Name
  const businessName = details.businessName || user?.name || "Business";

  // Business Logo
  const logo = businessLogo || details.businessLogo || "";

  const showLogo = Boolean(logo && logo !== failedLogo);

  const businessInitial = businessName.charAt(0).toUpperCase();

  // Invoice Language
  const selectedLanguage = languages.find(
    (language) => language.code === details.invoiceLanguage
  );

  const invoiceLanguage =
    selectedLanguage?.name ?? details.invoiceLanguage ?? "—";

  // Page Animation
  const pageAnimation = {
    hidden: {},

    visible: {
      transition: {
        staggerChildren: reduceMotion ? 0 : 0.07,
      },
    },
  };

  // Card Animation
  const cardAnimation = {
    hidden: {
      opacity: reduceMotion ? 1 : 0,
      y: reduceMotion ? 0 : 12,
    },

    visible: {
      opacity: 1,
      y: 0,

      transition: {
        duration: reduceMotion ? 0 : 0.4,
        ease: "easeOut",
      },
    },
  };

  // Retry Settings
  function handleRetry() {
    setRefresh((previous) => previous + 1);
  }

  // Settings Actions
  function handleSettingAction(action) {
    if (action === "contactSupport") {
      setShowSupport(true);
      return;
    }

    if (action === "shareApp") {
      setShowShare(true);
    }
  }

  // Close Contact Support
  function handleCloseSupport() {
    setShowSupport(false);
  }

  // Close Share Modal
  function handleCloseShare() {
    setShowShare(false);
  }

  // Frontend UI
  return (
    <>
      <main className="settings-page">
        <div className="settings-container">
          {/* Page Heading */}
          <motion.div
            className="settings-heading"
            initial={{
              opacity: reduceMotion ? 1 : 0,
              y: reduceMotion ? 0 : 8,
            }}
            animate={{
              opacity: 1,
              y: 0,
            }}
            transition={{
              duration: reduceMotion ? 0 : 0.4,
              ease: "easeOut",
            }}
          >
            <Link
              to="/"
              className="settings-back-btn"
              aria-label="Back to dashboard"
            >
              <FiArrowLeft size={20} aria-hidden="true" />
            </Link>

            <h1>Settings</h1>
          </motion.div>

          {/* Loading State */}
          {loading ? (
            <div className="settings-page-state" role="status">
              <p>Loading settings...</p>
            </div>
          ) : error ? (
            <div className="settings-page-state" role="alert">
              <p>{error}</p>

              <button
                type="button"
                className="settings-retry-btn"
                onClick={handleRetry}
              >
                Try Again
              </button>
            </div>
          ) : (
            <motion.div
              className="settings-layout"
              variants={pageAnimation}
              initial={reduceMotion ? false : "hidden"}
              animate="visible"
            >
              {/* Left Column */}
              <div className="settings-left-column">
                {/* Business Profile */}
                <motion.section
                  className="settings-card settings-account-card"
                  variants={cardAnimation}
                >
                  <div className="settings-account-info">
                    <div className="settings-business-logo">
                      {showLogo ? (
                        <img
                          src={logo}
                          alt={`${businessName} logo`}
                          referrerPolicy="no-referrer"
                          onError={() => setFailedLogo(logo)}
                        />
                      ) : (
                        <span>{businessInitial}</span>
                      )}
                    </div>

                    <div className="settings-account-details">
                      <h2>{businessName}</h2>

                      <p>{user?.email}</p>

                      <div className="settings-account-preferences">
                        <span>{details.defaultCurrency ?? "—"}</span>

                        <span className="settings-dot" aria-hidden="true" />

                        <span>{details.documentLabel ?? "—"}</span>

                        <span className="settings-dot" aria-hidden="true" />

                        <span>{invoiceLanguage}</span>
                      </div>
                    </div>
                  </div>

                  {/* Business Profile Link */}
                  <div className="settings-profile-link">
                    <span>View Business Profile</span>

                    <Link
                      to="/business-profile"
                      className="settings-profile-btn"
                      aria-label="View business profile"
                    >
                      <FiArrowRight size={19} aria-hidden="true" />
                    </Link>
                  </div>
                </motion.section>

                {/* BillQuick Pro */}
                <motion.section
                  className="settings-pro-card"
                  variants={cardAnimation}
                >
                  <div className="settings-pro-header">
                    <div className="settings-pro-icon">
                      <FiAward aria-hidden="true" />
                    </div>

                    <span className="settings-pro-status">Coming soon</span>
                  </div>

                  <div className="settings-pro-content">
                    <h2>BillQuick Pro</h2>

                    <p>Planned premium features for your business.</p>
                  </div>

                  <ul className="settings-pro-features">
                    {proFeatures.map((feature) => (
                      <li key={feature}>
                        <FiCheck aria-hidden="true" />

                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>

                  <button type="button" className="settings-pro-btn" disabled>
                    View Pro Plans
                  </button>
                </motion.section>

                {/* About Application */}
                <motion.section
                  className="settings-card settings-about-card"
                  variants={cardAnimation}
                >
                  <h2>
                    <FiInfo size={18} aria-hidden="true" />
                    About
                  </h2>

                  <div className="settings-about-row">
                    <span>Version</span>

                    <strong>{APP_VERSION}</strong>
                  </div>

                  <div className="settings-about-row">
                    <span>Invoices Created</span>

                    <strong>—</strong>
                  </div>

                  <div className="settings-about-row">
                    <span>Clients</span>

                    <strong>—</strong>
                  </div>
                </motion.section>
              </div>

              {/* Right Column */}
              <div className="settings-right-column">
                {settingsSections.map((section) => (
                  <motion.section
                    key={section.title}
                    className="settings-card settings-menu-card"
                    variants={cardAnimation}
                  >
                    <h2 className="settings-section-title">{section.title}</h2>

                    <div className="settings-list">
                      {section.items.map((item) => (
                        <SettingsRow
                          key={item.title}
                          item={item}
                          onAction={handleSettingAction}
                        />
                      ))}
                    </div>
                  </motion.section>
                ))}
              </div>
            </motion.div>
          )}
        </div>
      </main>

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

      {/* Share Application Modal */}
      {showShare && (
        <ShareAppModal show={showShare} onHide={handleCloseShare} />
      )}
    </>
  );
}

export default SettingsPage;
