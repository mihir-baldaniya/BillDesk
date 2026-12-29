import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL;

// Authentication Header
function getHeaders(token) {
  return {
    Authorization: `Bearer ${token}`,
  };
}

// GET - Report Data
export async function getReport(reportType, params, token) {
  const response = await axios.get(
    `${API_URL}/reports/${reportType}`,
    {
      headers: getHeaders(token),
      params,
    },
  );

  return response.data;
}

// GET - Export Report CSV
export async function downloadReport(reportType, params, token) {
  const response = await axios.get(
    `${API_URL}/reports/${reportType}`,
    {
      headers: getHeaders(token),
      params: {
        ...params,
        format: "csv",
      },
      responseType: "blob",
      validateStatus: () => true,
    },
  );

  if (response.status !== 200) {
    let message = "Unable to download report";

    if (response.data.type.includes("application/json")) {
      const result = await response.data
        .text()
        .then(JSON.parse)
        .catch(() => null);

      message = result?.message ?? message;
    }

    throw new Error(message);
  }

  if (response.data.type.includes("text/csv") === false) {
    throw new Error("Invalid report file");
  }

  return response.data;
}