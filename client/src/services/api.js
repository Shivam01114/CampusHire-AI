import axios from 'axios';

let unauthorizedHandler = null;

/**
 * Registers a callback invoked whenever the API responds with HTTP 401.
 * Used by AuthContext to clear stale client state and redirect to login.
 */
export function registerUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
  return () => {
    if (unauthorizedHandler === handler) {
      unauthorizedHandler = null;
    }
  };
}

/**
 * Normalizes Axios errors into a consistent shape with a user-friendly message.
 */
export function normalizeApiError(error) {
  const status = error?.response?.status ?? null;
  const serverMessage = error?.response?.data?.message;

  let message = 'An unexpected network error occurred. Please try again.';
  if (typeof serverMessage === 'string' && serverMessage.trim()) {
    message = serverMessage;
  } else if (error?.code === 'ECONNABORTED') {
    message = 'Request timed out. Please check your connection and retry.';
  } else if (!error?.response) {
    message = 'Unable to reach the CampusHire API server.';
  } else if (error?.message) {
    message = error.message;
  }

  const normalizedError = new Error(message);
  normalizedError.status = status;
  normalizedError.isNetworkError = !error?.response;
  normalizedError.originalError = error;
  return normalizedError;
}

function resolveApiBaseUrl() {
  const defaultUrl = import.meta.env.PROD
    ? 'https://campus-hire-ai-epa3.vercel.app/api'
    : 'http://localhost:5000/api';

  const raw = (import.meta.env.VITE_API_URL || defaultUrl).trim().replace(/\/$/, '');
  return raw.endsWith('/api') ? raw : `${raw}/api`;
}

const api = axios.create({
  baseURL: resolveApiBaseUrl(),
  withCredentials: true,
  timeout: 15000,
});

api.interceptors.request.use(
  (config) => {
    config.headers = config.headers || {};
    config.headers['X-Requested-With'] = 'XMLHttpRequest';
    return config;
  },
  (error) => Promise.reject(normalizeApiError(error))
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const normalized = normalizeApiError(error);

    if (normalized.status === 401 && typeof unauthorizedHandler === 'function') {
      unauthorizedHandler(normalized);
    }

    return Promise.reject(normalized);
  }
);

export default api;
