import { useEffect, useState } from "react";
import { FiRefreshCw } from "react-icons/fi";
import DashboardSummary from "./DashboardSummary";
import DashboardDateFilter from "./DashboardDateFilter";
import DashboardChart from "./DashboardChart";
import RecentInvoices from "./RecentInvoices";
import { getDashboard } from "../services/dashboardApi"; // API
import { getDateRange } from "../utils/dashboardDateRange";
import "../styles/DashboardAnalytics.css";

function DashboardAnalytics({
  token,
  currency = "INR",
}) {
  // Dashboard States
  const [dashboardData, setDashboardData] = useState(null);
  const [dateRange, setDateRange] = useState(() => getDateRange("this-year"),);

  // Page States
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);

  // Fetch Dashboard Information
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
          <p>Monitor your sales, invoices and payments.</p>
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

      {/* Loading State */}
      {loading ? (
        <div
          className="dashboard-analytics-loading"
          role="status"
        >
          Loading dashboard information...
        </div>
      ) : error ? (
        /* Error State */
        <div className="dashboard-analytics-error" role="alert">
          <p>{error}</p>

          <button
            type="button"
            onClick={handleRefresh}
          >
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

          {/* Monthly Sales and Payments */}
          <DashboardChart
            monthlySales={dashboardData.monthlySales}
            monthlyPayments={dashboardData.monthlyPayments}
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