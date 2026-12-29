// Validate Date Format
function isValidDate(value) {
  if (typeof value !== "string") return false;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value) === false) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return false;
  return date.toISOString().slice(0, 10) === value;
}

// Get Dashboard Date Range
function getDashboardDateRange(query) {
  const today = new Date();

  const currentYear = today.getUTCFullYear();
  const currentDate = today.toISOString().slice(0, 10);

  // Default Date Range
  const from = query.from ?? `${currentYear}-01-01`;
  const to = query.to ?? currentDate;

  // Validate Dates
  if (!isValidDate(from) || !isValidDate(to)) {
    return null;
  }

  const startDate = new Date(`${from}T00:00:00.000Z`);
  const endDate = new Date(`${to}T00:00:00.000Z`);

  if (startDate > endDate) {
    return null;
  }

  // Include Complete End Date
  endDate.setUTCDate(endDate.getUTCDate() + 1);

  return { from, to, startDate, endDate, };
}

// Export Utility
module.exports = {
  getDashboardDateRange,
};
