import axios from "axios";
const API_URL = import.meta.env.VITE_API_URL;
export async function getDashboard(params, token) {
  const response = await axios.get(`${API_URL}/dashboard`, {
    headers: { Authorization: `Bearer ${token}`, },
    params,
  });

  return response.data;
}