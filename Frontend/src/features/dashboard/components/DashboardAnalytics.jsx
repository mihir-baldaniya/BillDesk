import { useEffect, useState } from "react";
import { FiRefreshCw } from "react-icons/fi";

// Components
import DashboardSummary from "./DashboardSummary";
import DashboardDateFilter from "./DashboardDateFilter";
import DashboardChart from "./DashboardChart";
import RecentInvoices from "./RecentInvoices";

// API and Utilities
import { getDashboard } from "../services/dashboardApi";
import { getDateRange } from "../utils/dashboardDateRange";

// Styles
import "../styles/DashboardAnalytics.css";

function DashboardAnalytics({ token, currency = "INR" }) {
  // Dashboard States
  const [dashboardData, setDashboardData] = useState(null);
  const [dateRange, setDateRange] = useState(
    () => getDateRange("this-year"),
  );

  // Page States
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);

  // Load Dashboard
  useEffect(() => {
    if (!token) return;

    let active = true;

    async function loadDashboard() {
      setLoading(true);
      setError("");

      try {
        const result = await getDashboard(dateRange, token);

        if (!active) return;

        setDashboardData(result.data);
      } catch (error) {
        if (!active) return;

        setDashboardData(null);

        setError(
          error.response?.data?.message ??
            "Unable to load dashboard information",
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDashboard();

    return () => {
      active = false;
    };
  }, [token, dateRange, refresh]);

  // Update Date Range
  function handleDateRange(range) {
    setLoading(true);
    setDateRange(range);
  }

  // Refresh Dashboard
  function handleRefresh() {
    setLoading(true);
    setRefresh((value) => value + 1);
  }

  return (
    <section className="dashboard-analytics">
      {/* Analytics Header */}
      <header className="dashboard-analytics-header">
        <div>
          <h2>Business Overview</h2>
          <p>Monitor your sales, payments, expenses and cash flow.</p>
        </div>

        <div className="dashboard-analytics-actions">
          <DashboardDateFilter
            onChange={handleDateRange}
            disabled={loading}
          />

          <button
            type="button"
            className="dashboard-refresh-btn"
            title="Refresh Dashboard"
            aria-label="Refresh dashboard"
            disabled={loading}
            onClick={handleRefresh}
          >
            <FiRefreshCw />
          </button>
        </div>
      </header>

      {/* Dashboard Information */}
      {loading ? (
        <div className="dashboard-analytics-loading" role="status">
          Loading dashboard information...
        </div>
      ) : error ? (
        <div className="dashboard-analytics-error" role="alert">
          <p>{error}</p>

          <button type="button" onClick={handleRefresh}>
            Try Again
          </button>
        </div>
      ) : dashboardData ? (
        <>
          {/* Business Summary */}
          <DashboardSummary
            summary={dashboardData.summary}
            currency={currency}
          />

          {/* Monthly Financial Analytics */}
          <DashboardChart
            monthlySales={dashboardData.monthlySales}
            monthlyPayments={dashboardData.monthlyPayments}
            monthlyExpenses={dashboardData.monthlyExpenses ?? []}
            dateRange={dashboardData.dateRange}
            currency={currency}
          />

          {/* Recent Invoices */}
          <RecentInvoices
            invoices={dashboardData.recentInvoices}
          />
        </>
      ) : null}
    </section>
  );
}

export default DashboardAnalytics;