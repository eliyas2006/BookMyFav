import axios from 'axios';

export const TOKEN_STORAGE_KEY = 'bookmyfav_auth_token_v1';
export const USER_STORAGE_KEY = 'bookmyfav_auth_user_v1';

function resolveApiBaseUrl(rawUrl) {
  const value = (rawUrl || 'http://localhost:3000/api').trim().replace(/\/+$/, '');
  if (!value) return 'http://localhost:3000/api';
  if (value === '/api' || value.endsWith('/api')) return value;
  return `${value}/api`;
}

const API_BASE_URL = resolveApiBaseUrl(import.meta.env.VITE_API_BASE_URL);

export function getApiErrorMessage(err, fallback = 'An unexpected error occurred.') {
  if (err?.code === 'ECONNABORTED') {
    return 'Request timed out. The backend server may be waking up—please try again in a few seconds.';
  }

  if (!err?.response) {
    return 'Network or CORS error: Unable to reach the backend server. Please verify your connection and backend CORS configuration.';
  }

  const status = err.response.status;
  const serverMessage = err.response.data?.message;

  if (status === 400) {
    return serverMessage || 'Invalid request data. Please check your input fields.';
  }
  if (status === 401) {
    return serverMessage || 'Invalid email or password.';
  }
  if (status === 403) {
    return serverMessage || 'Access denied or origin not permitted by CORS.';
  }
  if (status === 409) {
    return serverMessage || 'Conflict with existing record.';
  }
  if (status === 502 || status === 503 || status === 504) {
    return 'Backend service is temporarily unavailable. Please try again shortly.';
  }
  if (status >= 500) {
    return 'Internal server error occurred. Please try again later.';
  }

  return serverMessage || fallback;
}

let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function storeAuthSession(token, user) {
  try {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearAuthSession() {
  try {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 45000,
});

apiClient.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const requestUrl = error?.config?.url || '';
    const isAuthCredentialEndpoint =
      requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register');

    if (status === 401 && !isAuthCredentialEndpoint) {
      clearAuthSession();
      if (typeof unauthorizedHandler === 'function') {
        unauthorizedHandler();
      }
    }

    return Promise.reject(error);
  }
);

export default apiClient;
