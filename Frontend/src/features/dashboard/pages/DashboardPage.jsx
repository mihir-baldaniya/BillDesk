import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import axios from "axios";
import ShareAppModal from "../components/ShareAppModal";
import "../styles/DashboardPage.css";

const API_URL = import.meta.env.VITE_API_URL;

// Dashboard Icons
const icons = {
  revenue: (
    <>
      <path d="m3 17 6-6 4 4 8-8" />
      <path d="M15 7h6v6" />
    </>
  ),

  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M16 3v4M8 3v4M3 10h18" />
    </>
  ),

  outstanding: (
    <>
      <path d="M9 5H5v16h14V5h-4" />
      <rect x="9" y="3" width="6" height="4" rx="1" />
      <path d="M9 12h6M9 16h4" />
    </>
  ),

  overdue: (
    <>
      <path d="M10.3 3.9 2.2 18a2 2 0 0 0 1.7 3h16.2a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
      <path d="M12 9v4M12 17h.01" />
    </>
  ),

  received: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M21 10h-6v4h6M16 12h.01" />
    </>
  ),

  paid: (
    <>
      <rect x="4" y="3" width="16" height="18" rx="2" />
      <path d="M8 7h8M8 11h3M8 15l3 3 5-6" />
    </>
  ),

  invoice: (
    <>
      <path d="M4 3h16v18l-4-2-4 2-4-2-4 2V3Z" />
      <path d="M8 7h8M8 11h8M8 15h5" />
    </>
  ),

  reports: (
    <>
      <path d="M5 20V10M12 20V4M19 20v-6" />
    </>
  ),

  share: (
    <>
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <path d="m8.7 13.5 6.6 4M15.3 6.5l-6.6 4" />
    </>
  ),

  plus: (
    <>
      <path d="M12 5v14M5 12h14" />
    </>
  ),
};

function DashboardPage() {
  const { user, token } = useOutletContext();

  const [details, setDetails] = useState({});
  const [error, setError] = useState("");
  const [showShare, setShowShare] = useState(false);

  // Load Business Details
  useEffect(() => {
    axios
      .get(`${API_URL}/details/status`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      .then((response) => {
        if (response.data.status) {
          setDetails(response.data.data);
        }
      })
      .catch((error) => {
        setError(
          error.response?.data?.message ||
            "Unable to load business details.",
        );
      });
  }, [token]);

  // Business Name and Greeting
  const businessName = details.businessName || user?.name || "User";

  const currentHour = new Date().getHours();

  let greeting = "Good evening";

  if (currentHour < 12) {
    greeting = "Good morning";
  } else if (currentHour < 17) {
    greeting = "Good afternoon";
  }

  // Format Amount Using Business Currency
  const currency = details.defaultCurrency || "INR";

  const defaultAmount = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(0);

  // Analytics Cards
  const analyticsCards = [
    {
      title: "Total Revenue",
      value: defaultAmount,
      icon: "revenue",
    },
    {
      title: "This Month",
      value: defaultAmount,
      icon: "calendar",
    },
    {
      title: "Outstanding",
      value: defaultAmount,
      icon: "outstanding",
    },
    {
      title: "Overdue",
      value: defaultAmount,
      icon: "overdue",
    },
    {
      title: "Received",
      value: defaultAmount,
      icon: "received",
    },
    {
      title: "Invoices Paid",
      value: "0 of 0",
      icon: "paid",
    },
  ];

  // Frontend UI
  return (
    <>
      <main className="dashboard-page">
        <div className="dashboard-container">
          {/* Dashboard Header */}
          <div className="dashboard-header">
            <div className="dashboard-greeting">
              <p>{greeting}!</p>
              <h1>{businessName}</h1>
            </div>

            <button
              type="button"
              className="dashboard-new-invoice-btn"
              disabled
            >
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                {icons.plus}
              </svg>

              New Invoice
            </button>
          </div>

          {error && (
            <div className="dashboard-error" role="alert">
              {error}
            </div>
          )}

          {/* Business Analytics */}
          <div className="dashboard-analytics-grid">
            {analyticsCards.map((card) => (
              <div
                className="dashboard-analytics-card"
                key={card.title}
              >
                <div className="dashboard-analytics-icon">
                  <svg
                    width="28"
                    height="28"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    {icons[card.icon]}
                  </svg>
                </div>

                <div className="dashboard-analytics-details">
                  <h2>{card.value}</h2>
                  <p>{card.title}</p>
                </div>
              </div>
            ))}
          </div>

          <p className="dashboard-data-notice">
            Live statistics will be available once the invoice module
            is connected.
          </p>

          {/* Quick Actions */}
          <section className="dashboard-section">
            <h2 className="dashboard-section-title">
              Quick Actions
            </h2>

            <div className="dashboard-quick-actions">
              <button
                type="button"
                className="dashboard-action-card"
                disabled
              >
                <div className="dashboard-action-icon">
                  <svg
                    width="27"
                    height="27"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    {icons.invoice}
                  </svg>
                </div>

                <span className="dashboard-action-title">
                  New Invoice
                </span>
              </button>

              <button
                type="button"
                className="dashboard-action-card"
                disabled
              >
                <div className="dashboard-action-icon">
                  <svg
                    width="27"
                    height="27"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    {icons.reports}
                  </svg>
                </div>

                <span className="dashboard-action-title">
                  Reports
                </span>
              </button>

              <button
                type="button"
                className="dashboard-action-card"
                onClick={() => setShowShare(true)}
              >
                <div className="dashboard-action-icon">
                  <svg
                    width="27"
                    height="27"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    {icons.share}
                  </svg>
                </div>

                <span className="dashboard-action-title">
                  Share App
                </span>
              </button>
            </div>
          </section>

          {/* Recent Invoices */}
          <section className="dashboard-section">
            <h2 className="dashboard-section-title">
              Recent Invoices
            </h2>

            <div className="dashboard-empty-card">
              <div className="dashboard-empty-icon">
                <svg
                  width="48"
                  height="48"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  {icons.invoice}
                </svg>
              </div>

              <h3>No invoices yet</h3>
              <p>Start by creating your first invoice.</p>
            </div>
          </section>
        </div>
      </main>

      {/* Share App Popup */}
      <ShareAppModal
        show={showShare}
        onHide={() => setShowShare(false)}
      />
    </>
  );
}

export default DashboardPage;