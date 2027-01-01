// Imports
import { useState } from "react";
import { FiDownload } from "react-icons/fi";
// API Services
import { downloadReport } from "../services/reportApi";
// Report Export
function ReportExport({
  reportType,
  dateRange,
  token,
  disabled = false,
}) {
  // Export States
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");
  const isDisabled = disabled || exporting;
  // Download Report
  async function handleDownload() {
    if (isDisabled) return;
    setExporting(true);
    setError("");
    let url = "";
    try {
      const blob = await downloadReport(
        reportType,
        dateRange,
        token,
      );
      // Download CSV File
      url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${reportType}-report.csv`;
      document.body.appendChild(link);
      try {
        link.click();
      } finally {
        link.remove();
      }
    } catch (error) {
      setError(
        error.response?.data?.message ??
          error.message ??
          "Unable to download report",
      );
    } finally {
      // Release Download URL
      if (url) {
        window.setTimeout(() => {
          URL.revokeObjectURL(url);
        }, 1000);
      }
      setExporting(false);
    }
  }
  // Frontend UI
  return (
    <>
      <div className="report-export">
        <button
          type="button"
          className="report-export-btn"
          disabled={isDisabled}
          onClick={handleDownload}
        >
          <FiDownload aria-hidden="true" />
          {exporting ? "Downloading..." : "Export CSV"}
        </button>
        {error && (
          <p className="report-export-error" role="alert">
            {error}
          </p>
        )}
      </div>
    </>
  );
}
export default ReportExport;