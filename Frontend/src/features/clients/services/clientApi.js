import axios from "axios";

// API Configuration
const API_URL = import.meta.env.VITE_API_URL;

// Get All Clients
export function getAllClients(token, page = 1, limit = 10, search = "") {
  return axios.get(`${API_URL}/client`, {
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

// Create Client
export function createClient(token, data) {
  return axios.post(`${API_URL}/client`, data, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}

// Update Client
export function updateClient(token, id, data) {
  return axios.put(`${API_URL}/client/${id}`, data, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}

// Delete Client
export function deleteClient(token, id) {
  return axios.delete(`${API_URL}/client/${id}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}
