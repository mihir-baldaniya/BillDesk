import { useState } from "react";
import { FiCalendar, FiChevronDown } from "react-icons/fi";
import { dateRangeOptions, getDateRange, validateDateRange, } from "../utils/dashboardDateRange";
import "../styles/DashboardDateFilter.css";

function DashboardDateFilter({ onChange, disabled = false }) {
  const [selectedRange, setSelectedRange] = useState("this-year");  // Date Filter States
  const [dateRange, setDateRange] = useState(() => getDateRange("this-year"),);
  const [error, setError] = useState("");

  // Select Date Range
  function handleRangeChange(event) {
    const value = event.target.value;

    setSelectedRange(value);
    setError("");

    if (value === "custom") return;

    const range = getDateRange(value);

    setDateRange(range);
    onChange(range);
  }

  // Update Custom Date
  function handleDateChange(name, value) {
    setDateRange({
      ...dateRange,
      [name]: value,
    });

    setError("");
  }

  // Apply Custom Date Range
  function handleApply(event) {
    event.preventDefault();

    const message = validateDateRange(
      dateRange.from,
      dateRange.to,
    );

    if (message) {
      setError(message);
      return;
    }

    setError("");
    onChange(dateRange);
  }

  return (
    <form
      className="dashboard-date-filter"
      onSubmit={handleApply}
    >
      {/* Date Range Selector */}
      <div className="dashboard-date-select">
        <FiCalendar className="dashboard-date-icon" />

        <select
          aria-label="Dashboard date range"
          value={selectedRange}
          disabled={disabled}
          onChange={handleRangeChange}
        >
          {dateRangeOptions.map((option) => (
            <option
              key={option.value}
              value={option.value}
            >
              {option.label}
            </option>
          ))}
        </select>

        <FiChevronDown className="dashboard-date-arrow" />
      </div>

      {/* Custom Date Range */}
      {selectedRange === "custom" ? (
        <div className="dashboard-custom-range">
          <label className="dashboard-date-field">
            <span>From Date</span>

            <input
              type="date"
              value={dateRange.from}
              disabled={disabled}
              onChange={(event) =>
                handleDateChange("from", event.target.value)
              }
            />
          </label>

          <label className="dashboard-date-field">
            <span>To Date</span>

            <input
              type="date"
              value={dateRange.to}
              disabled={disabled}
              onChange={(event) =>
                handleDateChange("to", event.target.value)
              }
            />
          </label>

          <button
            type="submit"
            className="dashboard-date-apply"
            disabled={disabled}
          >
            Apply
          </button>
        </div>
      ) : null}

      {/* Validation Error */}
      {error ? (
        <p className="dashboard-date-error" role="alert">
          {error}
        </p>
      ) : null}
    </form>
  );
}

export default DashboardDateFilter;