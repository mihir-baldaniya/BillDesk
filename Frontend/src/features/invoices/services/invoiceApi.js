// Imports
import axios from "axios";

// Environment Variables
const API_URL = import.meta.env.VITE_API_URL;

// Authentication Header
function getHeaders(token) {
  return {
    Authorization: `Bearer ${token}`,
  };
}

// GET - Invoice Options
export async function getInvoiceOptions(token) {
  const response = await axios.get(`${API_URL}/invoice/options`, {
    headers: getHeaders(token),
  });

  return response.data;
}

// GET - Invoice Preferences
export async function getInvoicePreferences(token) {
  const response = await axios.get(`${API_URL}/invoice/preferences`, {
    headers: getHeaders(token),
  });

  return response.data;
}

// POST - Complete Invoice Setup
export async function completeInvoiceSetup(data, token) {
  const response = await axios.post(`${API_URL}/invoice/setup`, data, {
    headers: getHeaders(token),
  });

  return response.data;
}

// PUT - Update Invoice Preferences
export async function updateInvoicePreferences(data, token) {
  const response = await axios.put(`${API_URL}/invoice/preferences`, data, {
    headers: getHeaders(token),
  });

  return response.data;
}

// POST - Create Invoice
export async function createInvoice(data, token) {
  const response = await axios.post(`${API_URL}/invoice`, data, {
    headers: getHeaders(token),
  });

  return response.data;
}

// GET - All Invoices
export async function getInvoices(params, token) {
  const response = await axios.get(`${API_URL}/invoice`, {
    headers: getHeaders(token),
    params,
  });

  return response.data;
}

// GET - Single Invoice
export async function getInvoice(id, token) {
  const response = await axios.get(`${API_URL}/invoice/${id}`, {
    headers: getHeaders(token),
  });

  return response.data;
}

// PUT - Update Invoice
export async function updateInvoice(id, data, token) {
  const response = await axios.put(`${API_URL}/invoice/${id}`, data, {
    headers: getHeaders(token),
  });

  return response.data;
}

// PATCH - Update Invoice Status
export async function updateInvoiceStatus(id, data, token) {
  const response = await axios.patch(
    `${API_URL}/invoice/${id}/status`,
    data,
    {
      headers: getHeaders(token),
    },
  );

  return response.data;
}

// DELETE - Draft Invoice
export async function deleteInvoice(id, token) {
  const response = await axios.delete(`${API_URL}/invoice/${id}`, {
    headers: getHeaders(token),
  });

  return response.data;
}

// GET - Download Invoice PDF
export async function downloadInvoicePdf(id, token) {
  const response = await axios.get(`${API_URL}/invoice/${id}/pdf`, {
    headers: getHeaders(token),
    responseType: "blob",
    validateStatus: () => true,
  });

  // Handle API Errors
  if (response.status !== 200) {
    let message = "Unable to download invoice";

    if (response.data.type.includes("application/json")) {
      const result = await response.data
        .text()
        .then(JSON.parse)
        .catch(() => null);

      message = result?.message ?? message;
    }

    throw new Error(message);
  }

  // Validate PDF Response
  if (!response.data.type.includes("application/pdf")) {
    throw new Error("Invalid PDF response");
  }

  return response.data;
}

// POST - Share Invoice by Email
export async function shareInvoiceEmail(id, token) {
  const response = await axios.post(
    `${API_URL}/invoice/${id}/share/email`,
    {},
    {
      headers: getHeaders(token),
    },
  );

  return response.data;
}

// POST - Record Invoice Payment
export async function recordInvoicePayment(id, data, token) {
  const response = await axios.post(
    `${API_URL}/invoice/${id}/payments`,
    data,
    {
      headers: getHeaders(token),
    },
  );

  return response.data;
}

// GET - Invoice Payment History
export async function getInvoicePayments(id, token) {
  const response = await axios.get(
    `${API_URL}/invoice/${id}/payments`,
    {
      headers: getHeaders(token),
    },
  );

  return response.data;
}

// PATCH - Reverse Invoice Payment
export async function voidInvoicePayment(id, paymentId, token) {
  const response = await axios.patch(
    `${API_URL}/invoice/${id}/payments/${paymentId}/void`,
    {},
    {
      headers: getHeaders(token),
    },
  );

  return response.data;
}