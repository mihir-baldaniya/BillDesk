import { useState } from "react";
import { FiDownload } from "react-icons/fi";
import { downloadReport } from "../services/reportApi"; // API


function ReportExport({
  reportType,
  dateRange,
  token,
  disabled = false,
}) {
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");

  // Download Report
  async function handleDownload() {
    setExporting(true);
    setError("");

    try {
      const blob = await downloadReport(
        reportType,
        dateRange,
        token,
      );

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = `${reportType}-report.csv`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.setTimeout(() => {
        URL.revokeObjectURL(url);
      }, 1000);
    } catch (error) {
      setError(
        error.response?.data?.message ??
          error.message ??
          "Unable to download report",
      );
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="report-export">
      <button
        type="button"
        className="report-export-btn"
        disabled={disabled || exporting}
        onClick={handleDownload}
      >
        <FiDownload />
        {exporting ? "Downloading..." : "Export CSV"}
      </button>

      {error ? (
        <p className="report-export-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export default ReportExport;