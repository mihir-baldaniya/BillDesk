import { useEffect, useState } from "react";
import { useOutletContext, useSearchParams } from "react-router-dom";

// Styles
import "../styles/ReportsPage.css";

import { getReport } from "../services/reportApi"; // API

// Components
import ReportFilters from "../components/ReportFilters";
import ReportSummary from "../components/ReportSummary";
import ReportTable from "../components/ReportTable";
import ReportPagination from "../components/ReportPagination";
import ReportExport from "../components/ReportExport";

// Report Options
import { defaultReport, reportOptions } from "../constants/reportOptions";

// Default Date Range
function getDefaultDateRange() {
  const today = new Date().toISOString().slice(0, 10);
  const year = today.slice(0, 4);

  return {
    from: `${year}-01-01`,
    to: today,
  };
}

function ReportsPage() {
  const { token } = useOutletContext();

  // Report States
  const [searchParams, setSearchParams] = useSearchParams();

  const selectedReport = searchParams.get("type");

  const validReport = reportOptions.some(
    (option) => option.value === selectedReport,
  );

  const reportType = validReport ? selectedReport : defaultReport;
  const [dateRange, setDateRange] = useState(getDefaultDateRange);
  const [reportData, setReportData] = useState(null);
  const [page, setPage] = useState(1);

  // Page States
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Load Report
  useEffect(() => {
    let active = true;

    async function loadReport() {
      setLoading(true);
      setError("");
      setReportData(null);

      try {
        const params = {
          ...dateRange,
          page,
        };

        const result = await getReport(
          reportType,
          params,
          token,
        );

        if (active === false) return;

        setReportData(result.data);
      } catch (error) {
        if (active === false) return;

        setError(
          error.response?.data?.message ??
          error.message ??
          "Unable to load report",
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    loadReport();

    return () => {
      active = false;
    };
  }, [token, reportType, dateRange, page]);

  // Change Report Type
  function handleReportChange(value) {
    if (value === reportType && page === 1) return;
    setLoading(true);
    setSearchParams({ type: value }, { replace: true });
    setPage(1);
  }

  // Apply Date Filters
  function handleApplyFilters(range) {
    setLoading(true);
    setDateRange(range);
    setPage(1);
  }

  // Change Page
  function handlePageChange(value) {
    if (value === page) return;
    setLoading(true);
    setPage(value);
  }
  return (
    <main className="reports-page">
      {/* Page Header */}
      <header className="reports-page-header">
        <div>
          <h1>Reports</h1>
          <p>View and analyze your business performance.</p>
        </div>

        <ReportExport
          reportType={reportType}
          dateRange={dateRange}
          token={token}
          disabled={loading || reportData === null}
        />
      </header>

      {/* Report Filters */}
      <ReportFilters
        reportType={reportType}
        dateRange={dateRange}
        onReportChange={handleReportChange}
        onApply={handleApplyFilters}
        disabled={loading}
      />

      {/* Error Message */}
      {error ? (
        <p className="reports-page-error" role="alert">
          {error}
        </p>
      ) : null}

      {/* Loading State */}
      {loading ? (
        <div className="reports-page-loading">
          Loading report...
        </div>
      ) : null}

      {/* Report Information */}
      {!loading && reportData ? (
        <>
          <ReportSummary
            reportType={reportType}
            summary={reportData.summary}
          />
          {/* Category-wise Expenses */}
          {reportType === "expenses" ? (
            <section className="report-summary">
              <h3 className="report-summary-heading">
                Category-wise Expenses
              </h3>

              <div className="reports-data-section">
                <ReportTable
                  reportType="expenseCategories"
                  data={reportData}
                />
              </div>
            </section>
          ) : null}

          <section className="reports-data-section">
            <ReportTable
              reportType={reportType}
              data={reportData}
            />

            <ReportPagination
              pagination={reportData.pagination}
              onPageChange={handlePageChange}
              disabled={loading}
            />
          </section>
        </>
      ) : null}
    </main>
  );
}

export default ReportsPage;