import axios from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_URL?.replace(/\/$/, "") || "http://localhost:4000/api";

const TOKEN_STORAGE_KEY = "fleetops_token";

export function getStoredToken() {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error?.config;
    const method = String(config?.method || "").toLowerCase();
    const status = error?.response?.status;
    const isTransient = !error?.response || status === 500 || status === 502 || status === 503 || status === 504;

    if (config && method === "get" && isTransient && !config.__retriedTransient) {
      config.__retriedTransient = true;
      await new Promise((resolve) => setTimeout(resolve, 450));
      return api.request(config);
    }

    return Promise.reject(error);
  }
);

export function extractErrorMessage(err, fallback = "Something went wrong") {
  const apiError = err?.response?.data?.error;
  if (apiError) {
    if (Array.isArray(apiError.details) && apiError.details.length > 0) {
      const detailsText = apiError.details
        .map((d) => (d.field ? `${d.field}: ${d.message}` : d.message))
        .join("; ");
      return `${apiError.message} (${detailsText})`;
    }
    return apiError.message || fallback;
  }
  return err?.message || fallback;
}
