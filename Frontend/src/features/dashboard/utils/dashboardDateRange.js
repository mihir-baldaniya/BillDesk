export const dateRangeOptions = [
  { label: "This Month", value: "this-month" },
  { label: "Last Month", value: "last-month" },
  { label: "Last 3 Months", value: "last-3-months" },
  { label: "Last 6 Months", value: "last-6-months" },
  { label: "This Year", value: "this-year" },
  { label: "Custom Range", value: "custom" },
];
// Format Date (YYYY-MM-DD)
function formatDate(date) {
  return date.toISOString().slice(0, 10);
}
// Get Selected Date Range
export function getDateRange(value) {
  const today = new Date();
  const year = today.getUTCFullYear();
  const month = today.getUTCMonth();
  let from;
  let to = today;

  // Calculate Date Range
  switch (value) {
    case "this-month":
      from = new Date(Date.UTC(year, month, 1));
      break;

    case "last-month":
      from = new Date(Date.UTC(year, month - 1, 1));
      to = new Date(Date.UTC(year, month, 0));
      break;

    case "last-3-months":
      from = new Date(Date.UTC(year, month - 2, 1));
      break;

    case "last-6-months":
      from = new Date(Date.UTC(year, month - 5, 1));
      break;

    case "this-year":
      from = new Date(Date.UTC(year, 0, 1));
      break;

    case "custom":
      return {
        from: "",
        to: "",
      };

    default:
      from = new Date(Date.UTC(year, 0, 1));
      break;
  }

  return {
    from: formatDate(from),
    to: formatDate(to),
  };
}

// Validate Custom Date Range
export function validateDateRange(from, to) {
  if (!from || !to) {
    return "Please select both dates";
  }

  if (from > to) {
    return "Start date cannot be after end date";
  }

  return "";
}