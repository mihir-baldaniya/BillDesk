import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL;

// Get Expenses with Search, Filters and Pagination
export function getAllExpenses(
  token,
  page = 1,
  limit = 10,
  search = "",
  category = "",
  startDate = "",
  endDate = "",
) {
  return axios.get(`${API_URL}/expense`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    params: {
      page,
      limit,
      search,
      category,
      startDate,
      endDate,
    },
  });
}

// Create Expense
export function createExpense(token, data) {
  return axios.post(`${API_URL}/expense`, data, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}

// Update Expense
export function updateExpense(token, id, data) {
  return axios.put(`${API_URL}/expense/${id}`, data, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}

// Delete Expense
export function deleteExpense(token, id) {
  return axios.delete(`${API_URL}/expense/${id}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}