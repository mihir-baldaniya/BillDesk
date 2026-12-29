import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL;

// Authentication Header
function getHeaders(token) {
  return {
    Authorization: `Bearer ${token}`,
  };
}

// Get All Expenses
export function getAllExpenses(
  token,
  page = 1,
  limit = 10,
  search = "",
  category = "",
  startDate = "",
  endDate = "",
  paymentMethod = "",
) {
  return axios.get(`${API_URL}/expense`, {
    headers: getHeaders(token),
    params: {
      page,
      limit,
      search,
      category,
      startDate,
      endDate,
      paymentMethod,
    },
  });
}

// Create Expense
export function createExpense(token, data) {
  return axios.post(`${API_URL}/expense`, data, {
    headers: getHeaders(token),
  });
}

// Update Expense
export function updateExpense(token, id, data) {
  return axios.put(`${API_URL}/expense/${id}`, data, {
    headers: getHeaders(token),
  });
}

// Delete Expense
export function deleteExpense(token, id) {
  return axios.delete(`${API_URL}/expense/${id}`, {
    headers: getHeaders(token),
  });
}