import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL;

// Send support request to the management team
export function sendSupportRequest(token, data) {
  return axios.post(`${API_URL}/support`, data, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}