// Imports
import axios from "axios";

// Environment Variables
const API_URL = import.meta.env.VITE_API_URL;

// Authentication Configuration
function authConfig(token, signal) {
  return {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    signal,
  };
}

// 01. Register User
export const registerUser = (data) => {
  return axios.post(`${API_URL}/user/register`, data);
};

// 02. Login User
export const loginUser = (data) => {
  return axios.post(`${API_URL}/user/login`, data);
};

// 03. Google Login
export const googleLogin = (firebaseToken) => {
  return axios.post(
    `${API_URL}/user/google`,
    {},
    authConfig(firebaseToken),
  );
};

// 04. Link Google Account
export const linkGoogleAccount = (data, token) => {
  return axios.post(
    `${API_URL}/user/link-google`,
    data,
    authConfig(token),
  );
};

// 05. Set Password
export const setPassword = (data, token) => {
  return axios.post(
    `${API_URL}/user/set-password`,
    data,
    authConfig(token),
  );
};

// 06. Change Password
export const changePassword = (data, token) => {
  return axios.patch(
    `${API_URL}/user/change-password`,
    data,
    authConfig(token),
  );
};

// 07. Get User Profile
export const getMyProfile = (token, signal) => {
  return axios.post(
    `${API_URL}/user/myprofile`,
    {},
    authConfig(token, signal),
  );
};

// 08. Update User
export const updateUser = (id, data, token) => {
  return axios.put(
    `${API_URL}/user/${id}`,
    data,
    authConfig(token),
  );
};

// 09. Delete User
export const deleteUser = (id, token) => {
  return axios.delete(
    `${API_URL}/user/${id}`,
    authConfig(token),
  );
};