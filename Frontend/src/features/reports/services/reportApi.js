import axios from "axios";
// Environment Variables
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
  // Validate Report Response
  if (!response.data?.status || !response.data?.data) {
    throw new Error(
      response.data?.message || "Unable to load report",
    );
  }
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
  const blob = response.data;
  // Validate Response Type
  if (!(blob instanceof Blob)) {
    throw new Error("Invalid report response");
  }
  const contentType = (
    blob.type ||
    response.headers["content-type"] ||
    ""
  ).toLowerCase();
  // Handle API Errors
  if (response.status !== 200) {
    let message = "Unable to download report";
    if (
      contentType.includes("application/json") ||
      contentType.includes("+json")
    ) {
      const result = await blob
        .text()
        .then(JSON.parse)
        .catch(() => null);
      message = result?.message || message;
    }
    throw new Error(message);
  }
  // Validate CSV File
  if (!contentType.includes("text/csv")) {
    throw new Error("Invalid report file");
  }
  if (blob.size === 0) {
    throw new Error("Report file is empty");
  }
  return blob;
}