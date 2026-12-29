import { useState } from "react";
import { FiFilter } from "react-icons/fi";
import { reportOptions } from "../constants/reportOptions";
import { dateRangeOptions, getDateRange } from "../../dashboard/utils/dashboardDateRange"; // Date Range Utility

function ReportFilters({
  reportType,
  dateRange,
  onReportChange,
  onApply,
  disabled = false,
}) {
  // Filter States
  const [rangeType, setRangeType] = useState("custom");
  const [from, setFrom] = useState(dateRange.from);
  const [to, setTo] = useState(dateRange.to);
  const [error, setError] = useState("");

  // Select Date Range
  function handleDateRange(value) {
    setRangeType(value);
    setError("");

    if (value === "custom") return;

    const range = getDateRange(value);

    setFrom(range.from);
    setTo(range.to);
  }

  // Apply Filters
  function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!from || !to) {
      setError("Please select start and end dates");
      return;
    }

    if (from > to) {
      setError("Start date cannot be after end date");
      return;
    }

    onApply({ from, to });
  }

  return (
    <section className="report-filters">
      <form
        className="report-filter-form"
        onSubmit={handleSubmit}
      >
        {/* Report Type */}
        <div className="report-filter-field">
          <label htmlFor="report-type">Report Type</label>

          <select
            id="report-type"
            value={reportType}
            disabled={disabled}
            onChange={(event) => onReportChange(event.target.value)}
          >
            {reportOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        {/* Date Range */}
        <div className="report-filter-field">
          <label htmlFor="report-range">Date Range</label>

          <select
            id="report-range"
            value={rangeType}
            disabled={disabled}
            onChange={(event) => handleDateRange(event.target.value)}
          >
            {dateRangeOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        {/* Start Date */}
        <div className="report-filter-field">
          <label htmlFor="report-from">From Date</label>

          <input
            id="report-from"
            type="date"
            value={from}
            disabled={disabled}
            required
            onChange={(event) => {
              setFrom(event.target.value);
              setRangeType("custom");
              setError("");
            }}
          />
        </div>

        {/* End Date */}
        <div className="report-filter-field">
          <label htmlFor="report-to">To Date</label>

          <input
            id="report-to"
            type="date"
            value={to}
            min={from}
            disabled={disabled}
            required
            onChange={(event) => {
              setTo(event.target.value);
              setRangeType("custom");
              setError("");
            }}
          />
        </div>

        {/* Apply Button */}
        <button
          type="submit"
          className="report-filter-btn"
          disabled={disabled}
        >
          <FiFilter />
          Apply Filter
        </button>
      </form>

      {error ? (
        <p className="report-filter-error" role="alert">
          {error}
        </p>
      ) : null}
    </section>
  );
}

export default ReportFilters;