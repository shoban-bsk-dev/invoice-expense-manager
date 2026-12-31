import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL}/api`
  : '/api';

export const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response && err.response.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
      return Promise.reject(err);
    }
    const status = err.response ? err.response.status : 0;
    const message =
      status >= 500
        ? 'Server error. Please try again.'
        : status === 0
          ? 'Network error. Check your connection and try again.'
          : null;
    if (message) {
      window.dispatchEvent(new CustomEvent('app:toast', { detail: { message, type: 'error' } }));
    }
    return Promise.reject(err);
  }
);

export const setToken = (token) => {
  if (token) {
    localStorage.setItem('token', token);
  } else {
    localStorage.removeItem('token');
  }
};

export const getToken = () => localStorage.getItem('token');

export default api;
