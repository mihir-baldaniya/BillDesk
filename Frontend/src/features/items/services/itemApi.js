import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL;

// Get Item Options
export function getItemOptions(token) {
  return axios.get(`${API_URL}/items/options`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}

// Get All Items with Search and Pagination
export function getAllItems(token, page = 1, limit = 6, search = "") {
  return axios.get(`${API_URL}/items`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    params: {
      page,
      limit,
      search,
    },
  });
}

// Get Single Item
export function getSingleItem(token, id) {
  return axios.get(`${API_URL}/items/${id}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}

// Create Item
export function createItem(token, formData) {
  return axios.post(`${API_URL}/items`, formData, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}

// Update Item
export function updateItem(token, id, formData) {
  return axios.put(`${API_URL}/items/${id}`, formData, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}

// Delete Item
export function deleteItem(token, id) {
  return axios.delete(`${API_URL}/items/${id}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}