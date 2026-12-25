// Imports
import { useEffect, useState } from "react";
import { Link, useNavigate, useOutletContext } from "react-router-dom";
import axios from "axios";

import PageTransition from "../../../shared/components/PageTransition";
import ContactSupportModal from "../components/ContactSupportModal";

import "../styles/SettingsPage.css";

const API_URL = import.meta.env.VITE_API_URL;
const APP_VERSION = import.meta.env.VITE_APP_VERSION ?? "—";

// Settings Icons
const icons = {
  business:
    "M3 21h18M5 21V3h10v18M15 9h4v12M8 7h1M11 7h1M8 11h1M11 11h1M8 15h1M11 15h1",
  expenses: "M5 3h14v18l-3-2-4 2-4-2-3 2V3ZM8 7h8M8 11h8M8 15h5",
  recurring:
    "M20 7v5h-5M4 17v-5h5M5 8a8 8 0 0 1 13-3l2 3M4 16l2 3a8 8 0 0 0 13-3",
  download: "M12 3v12M7 10l5 5 5-5M4 16v5h16v-5",
  invoice: "M6 3h8l5 5v13H6zM14 3v5h5M9 12h7M9 16h7",
  database:
    "M4 6a8 3 0 1 0 16 0 8 3 0 1 0-16 0M4 6v12c0 4 16 4 16 0V6M4 12c0 4 16 4 16 0",
  restore: "M3 12a9 9 0 1 0 3-7M3 4v8h8M12 7v5l3 2",
  star: "M12 2l3 6 7 1-5 5 1.2 7-6.2-3.3L5.8 21 7 14 2 9l7-1 3-6Z",
  support:
    "M3 14v-2a9 9 0 0 1 18 0v2M3 14h4v6H5a2 2 0 0 1-2-2zM21 14h-4v6h2a2 2 0 0 0 2-2zM17 20c0 2-3 2-5 2",
  privacy: "M12 2l8 4v6c0 5-4 8-8 10-4-2-8-5-8-10V6zM8 12l3 3 5-6",
  chevron: "m9 18 6-6-6-6",
  arrow: "M4 12h16M14 6l6 6-6 6",
};

// Settings Menu
const settingsSections = [
  {
    title: "Business",
    items: [
      {
        title: "Business Profile",
        description: "Update your business details, logo and preferences.",
        icon: "business",
        path: "/business-profile",
      },
      {
        title: "Expenses",
        description: "Manage and track your business expenses.",
        icon: "expenses",
        path: "/settings/expenses",
      },
      {
        title: "Recurring Invoices",
        description: "Create and manage repeating invoices.",
        icon: "recurring",
      },
    ],
  },
  {
    title: "Data Management",
    items: [
      {
        title: "Export GST Report",
        description: "Download your GST report for a selected period.",
        icon: "download",
      },
      {
        title: "Export All Invoices",
        description: "Download a copy of all your invoices.",
        icon: "invoice",
      },
      {
        title: "Backup Data",
        description: "Create a backup of your business data.",
        icon: "database",
      },
      {
        title: "Restore from Backup",
        description: "Restore your previously saved business data.",
        icon: "restore",
      },
    ],
  },
  {
    title: "Support",
    items: [
      {
        title: "Rate BillQuick",
        description: "Share your feedback and help us improve.",
        icon: "star",
      },
      {
        title: "Contact Support",
        description: "Get help from our support team.",
        icon: "support",
        action: "contactSupport",
      },
      {
        title: "Privacy Policy",
        description: "Learn how we handle your data and privacy.",
        icon: "privacy",
        path: "/settings/privacy-policy",
      },
    ],
  },
];

function SettingsPage() {
  const navigate = useNavigate();
  const { user, token, businessLogo } = useOutletContext();

  // Business Information
  const [details, setDetails] = useState({});
  const [languages, setLanguages] = useState([]);
  const [failedLogo, setFailedLogo] = useState("");

  // Page States
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);

  // Contact Support Modal
  const [showSupport, setShowSupport] = useState(false);

  // Load Business Information
  useEffect(() => {
    const controller = new AbortController();

    setLoading(true);
    setError("");

    const config = {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      signal: controller.signal,
    };

    Promise.all([
      axios.get(`${API_URL}/details/status`, config),
      axios.get(`${API_URL}/details/options`, config),
    ])
      .then(([detailsResponse, optionsResponse]) => {
        if (detailsResponse.data.status === false) {
          throw new Error(detailsResponse.data.message);
        }

        if (optionsResponse.data.status === false) {
          throw new Error(optionsResponse.data.message);
        }

        setDetails(detailsResponse.data.data);
        setLanguages(optionsResponse.data.data.languages);
      })
      .catch((error) => {
        if (axios.isCancel(error) === false) {
          setError(error.response?.data?.message ?? "Unable to load settings.");
        }
      })
      .finally(() => {
        if (controller.signal.aborted === false) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [token, refresh]);

  // Business Name
  let businessName = details.businessName;

  if (businessName === undefined || businessName === "") {
    businessName = user?.name ?? "Business";
  }

  // Business Logo
  let logo = businessLogo;

  if (logo === "") {
    logo = details.businessLogo ?? "";
  }

  let showLogo = false;

  if (logo) {
    showLogo = logo !== failedLogo;
  }

  const initial = businessName.charAt(0).toUpperCase();

  // Invoice Language
  const language = languages.find(
    (item) => item.code === details.invoiceLanguage,
  );

  const invoiceLanguage = language?.name ?? details.invoiceLanguage ?? "—";

  // Open Modal or Navigate to Selected Page
  function handleSettingClick(item) {
    if (item.action === "contactSupport") {
      setShowSupport(true);
      return;
    }

    if (item.path) {
      navigate(item.path);
    }
  }

  // Frontend UI
  return (
    <>
      {loading ? (
        <div className="auth-status">Loading settings...</div>
      ) : error ? (
        <div className="auth-status">
          <p>{error}</p>
          <button onClick={() => setRefresh(refresh + 1)}>Try Again</button>
        </div>
      ) : (
        <PageTransition>
          <main className="settings-page">
            <div className="settings-container">
              <div className="settings-heading">
                <h1>Settings</h1>
              </div>

              <div className="settings-layout">
                {/* Left Column */}
                <div className="settings-left-column">
                  {/* Business Account */}
                  <section className="settings-card settings-account-card">
                    <div className="settings-account-info">
                      <div className="settings-business-logo">
                        {showLogo ? (
                          <img
                            src={logo}
                            alt="Business Logo"
                            referrerPolicy="no-referrer"
                            onError={() => setFailedLogo(logo)}
                          />
                        ) : (
                          <span>{initial}</span>
                        )}
                      </div>

                      <div className="settings-account-details">
                        <h2>{businessName}</h2>
                        <p>{user?.email}</p>

                        <div className="settings-account-preferences">
                          <span>{details.defaultCurrency ?? "—"}</span>
                          <span className="settings-dot" />
                          <span>{details.documentLabel ?? "—"}</span>
                          <span className="settings-dot" />
                          <span>{invoiceLanguage}</span>
                        </div>
                      </div>
                    </div>

                    <Link
                      to="/business-profile"
                      className="settings-profile-link"
                    >
                      View Business Profile
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d={icons.arrow} />
                      </svg>
                    </Link>
                  </section>

                  {/* Pro Plan */}
                  <section className="settings-pro-card">
                    <div className="settings-pro-content">
                      <h2>Upgrade to Pro</h2>
                      <p>
                        Unlock advanced invoicing tools and manage your business
                        more efficiently.
                      </p>
                    </div>

                    <div
                      className="settings-pro-illustration"
                      aria-hidden="true"
                    >
                      <div className="settings-invoice-back" />
                      <div className="settings-invoice-middle" />

                      <div className="settings-invoice-front">
                        <span>INVOICE</span>
                        <div className="settings-invoice-line" />
                        <div className="settings-invoice-line short" />
                        <div className="settings-invoice-line" />
                        <div className="settings-invoice-line short" />
                        <div className="settings-invoice-total" />
                      </div>
                    </div>

                    <button type="button" className="settings-pro-btn" disabled>
                      View Pro Plans
                    </button>

                    <small className="settings-pro-status">
                      Plans coming soon
                    </small>
                  </section>

                  {/* About Application */}
                  <section className="settings-card settings-about-card">
                    <h2>About</h2>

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
                  </section>
                </div>

                {/* Settings Menu */}
                <div className="settings-right-column">
                  {settingsSections.map((section) => (
                    <section className="settings-card" key={section.title}>
                      <h2 className="settings-section-title">
                        {section.title}
                      </h2>

                      <div className="settings-list">
                        {section.items.map((item) => (
                          <button
                            type="button"
                            key={item.title}
                            className="settings-row"
                            disabled={!item.path && !item.action}
                            onClick={() => handleSettingClick(item)}
                          >
                            <span className="settings-row-icon">
                              <svg
                                width="23"
                                height="23"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.7"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                              >
                                <path d={icons[item.icon]} />
                              </svg>
                            </span>

                            <span className="settings-row-content">
                              <span className="settings-row-title">
                                {item.title}
                              </span>

                              <span className="settings-row-description">
                                {item.description}
                              </span>
                            </span>

                            {item.path || item.action ? (
                              <svg
                                width="18"
                                height="18"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.7"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                              >
                                <path d={icons.chevron} />
                              </svg>
                            ) : (
                              <span className="settings-coming-soon">
                                Coming soon
                              </span>
                            )}
                          </button>
                        ))}
                      </div>
                    </section>
                  ))}
                </div>
              </div>

              {/* Footer */}
              <footer className="settings-footer">
                Made with <strong>B's</strong>
              </footer>
            </div>
          </main>
        </PageTransition>
      )}

      {/* Contact Support Modal */}
      {showSupport && (
        <ContactSupportModal
          show={showSupport}
          user={user}
          token={token}
          onClose={() => setShowSupport(false)}
          initialRequestType="General Support"
        />
      )}
    </>
  );
}

export default SettingsPage;
