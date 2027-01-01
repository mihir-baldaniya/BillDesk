import axios from "axios";
// Environment Variables
const API_URL = import.meta.env.VITE_API_URL;

// Business API Configuration
function authConfig(token, signal) {
  return {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    signal,
  };
}

// 01. Get Business Setup Options
export const getBusinessOptions = (token, params = {}, signal) => {
  return axios.get(`${API_URL}/details/options`, {
    ...authConfig(token, signal),
    params,
  });
};

// 02. Get Business Setup Status
export const getBusinessStatus = (token, signal) => {
  return axios.get(
    `${API_URL}/details/status`,
    authConfig(token, signal),
  );
};

// 03. Get Saved Business Setup
export const getBusinessSetup = (token, signal) => {
  return axios.get(
    `${API_URL}/details/setup`,
    authConfig(token, signal),
  );
};

// 04. Save Business Setup Step
export const saveBusinessStep = (step, data, token, signal) => {
  return axios.put(
    `${API_URL}/details/setup/step/${step}`,
    data,
    authConfig(token, signal),
  );
};

// 05. Skip Business Setup
export const skipBusinessSetup = (token, signal) => {
  return axios.post(
    `${API_URL}/details/setup/skip`,
    {},
    authConfig(token, signal),
  );
};

// 06. Resume Business Setup
export const resumeBusinessSetup = (token, signal) => {
  return axios.post(
    `${API_URL}/details/setup/resume`,
    {},
    authConfig(token, signal),
  );
};

// 07. Complete Business Setup
export const completeBusinessSetup = (data, token, signal) => {
  return axios.post(
    `${API_URL}/details/setup/complete`,
    data,
    authConfig(token, signal),
  );
};

// 08. Get Business Profile
export const getBusinessDetails = (
  token,
  includeBankDetails = false,
  signal,
) => {
  return axios.get(`${API_URL}/details`, {
    ...authConfig(token, signal),
    params: includeBankDetails
      ? { includeBankDetails: true }
      : {},
  });
};

// 09. Update Business Profile
export const updateBusinessDetails = (data, token, signal) => {
  return axios.put(
    `${API_URL}/details`,
    data,
    authConfig(token, signal),
  );
};

// POST - Migrate Legacy Business Profile
export function migrateBusinessProfile(
  data,
  token,
  signal,
) {
  return axios.post(
    `${API_URL}/details/setup/migrate`,
    data,
    authConfig(token, signal),
  );
}