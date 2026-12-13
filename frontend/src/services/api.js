import axios from "axios";

export const API_BASE_URL =
  process.env.REACT_APP_API_URL || "http://localhost:5000";

export const USER_STORAGE_KEY = "user";
export const LOGOUT_EVENT = "auth:logout";

const api = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  withCredentials: true, // send the httpOnly auth cookie
});

// Also send the token as a Bearer header, for browsers that block
// third-party cookies when frontend and backend are on different domains.
api.interceptors.request.use((config) => {
  try {
    const user = JSON.parse(localStorage.getItem(USER_STORAGE_KEY));
    if (user?.token) {
      config.headers.Authorization = `Bearer ${user.token}`;
    }
  } catch {
    // ignore malformed storage
  }
  return config;
});

// Session expired or invalid: clear the local user so the UI shows logged-out.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem(USER_STORAGE_KEY);
      window.dispatchEvent(new Event(LOGOUT_EVENT));
    }
    return Promise.reject(error);
  }
);

// Extracts a human-readable message from an axios error.
export const getErrorMessage = (error, fallback = "Something went wrong.") =>
  error?.response?.data?.message ||
  error?.response?.data?.error ||
  (error?.request && !error?.response
    ? "Cannot reach the server. Is the backend running?"
    : null) ||
  fallback;

export default api;
