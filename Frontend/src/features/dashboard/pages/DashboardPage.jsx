// Imports
import { useEffect, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import axios from "axios";
import { FiFileText, FiPlus, FiBarChart2, FiShare2 } from "react-icons/fi";

// Components
import ShareAppModal from "../components/ShareAppModal";
import DashboardAnalytics from "../components/DashboardAnalytics";

// Styles
import "../styles/DashboardPage.css";

const API_URL = import.meta.env.VITE_API_URL;

function DashboardPage() {
  const navigate = useNavigate();
  const { user, token } = useOutletContext();

  // Business Details States
  const [details, setDetails] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Share App State
  const [showShare, setShowShare] = useState(false);

  // Load Business Details
  useEffect(() => {
    if (!token) return;

    let active = true;

    async function loadBusinessDetails() {
      setLoading(true);
      setError("");
      setDetails({});

      try {
        const response = await axios.get(`${API_URL}/details/status`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!active) return;

        if (response.data.status) {
          setDetails(response.data.data);
        }
      } catch (error) {
        if (!active) return;

        setError(
          error.response?.data?.message ??
            "Unable to load business details",
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    loadBusinessDetails();

    return () => {
      active = false;
    };
  }, [token]);

  // Business Information
  const businessName = details.businessName || user?.name || "User";
  const currency = details.defaultCurrency || "INR";

  // Dashboard Greeting
  const currentHour = new Date().getHours();

  let greeting = "Good evening";

  if (currentHour < 12) {
    greeting = "Good morning";
  } else if (currentHour < 17) {
    greeting = "Good afternoon";
  }

  // Create New Invoice
  function handleNewInvoice() {
    if (details.invoiceSetupCompleted === false) {
      navigate("/invoices/setup");
      return;
    }

    navigate("/invoices/new");
  }

  // Quick Actions
  const quickActions = [
    {
      title: "New Invoice",
      icon: FiFileText,
      onClick: handleNewInvoice,
      disabled: loading,
    },
    {
      title: "Reports",
      icon: FiBarChart2,
      onClick: () => navigate("/reports"),
      disabled: false,
    },
    {
      title: "Share App",
      icon: FiShare2,
      onClick: () => setShowShare(true),
      disabled: false,
    },
  ];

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
              disabled={loading}
              onClick={handleNewInvoice}
            >
              <FiPlus size={22} />
              New Invoice
            </button>
          </div>

          {/* Error Message */}
          {error ? (
            <div className="dashboard-error" role="alert">
              {error}
            </div>
          ) : null}

          {/* Quick Actions */}
          <section className="dashboard-section">
            <h2 className="dashboard-section-title">
              Quick Actions
            </h2>

            <div className="dashboard-quick-actions">
              {quickActions.map((action) => (
                <button
                  key={action.title}
                  type="button"
                  className="dashboard-action-card"
                  disabled={action.disabled}
                  onClick={action.onClick}
                >
                  <div className="dashboard-action-icon">
                    <action.icon size={27} />
                  </div>

                  <span className="dashboard-action-title">
                    {action.title}
                  </span>
                </button>
              ))}
            </div>
          </section>

          {/* Business Analytics */}
          {loading ? (
            <p className="dashboard-data-notice" role="status">
              Loading business information...
            </p>
          ) : token ? (
            <DashboardAnalytics
              token={token}
              currency={currency}
            />
          ) : null}
        </div>
      </main>

      {/* Share App Modal */}
      <ShareAppModal
        show={showShare}
        onHide={() => setShowShare(false)}
      />
    </>
  );
}

export default DashboardPage;