// Imports
import axios from "axios";

// Environment Variables
const API_URL = import.meta.env.VITE_API_URL;

// 01. Register User
export const registerUser = (newUser) => {
  return axios.post(`${API_URL}/user/register`, newUser);
};

// 02. Login User
export const loginUser = (user) => {
  return axios.post(`${API_URL}/user/login`, user);
};

// 03. Google Login
export const googleLogin = (firebaseToken) => {
  return axios.post(
    `${API_URL}/user/google`,
    {},
    {
      headers: {
        Authorization: `Bearer ${firebaseToken}`,
      },
    },
  );
};

// 04. Link Google Account
export const linkGoogleAccount = (data, token) => {
  return axios.post(`${API_URL}/user/link-google`, data, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
};

// 05. Set Password
export const setPassword = (data, token) => {
  return axios.post(`${API_URL}/user/set-password`, data, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
};

// 06. Change Password
export const changePassword = (data, token) => {
  return axios.patch(`${API_URL}/user/change-password`, data, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
};

// 07. Get User Profile
export const getMyProfile = (token) => {
  return axios.post(
    `${API_URL}/user/myprofile`,
    {},
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );
};

// 08. Update User
export const updateUser = (id, data, token) => {
  return axios.put(`${API_URL}/user/${id}`, data, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
};

// 09. Delete User
export const deleteUser = (id, token) => {
  return axios.delete(`${API_URL}/user/${id}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
};