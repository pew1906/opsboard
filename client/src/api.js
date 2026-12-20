import axios from 'axios';

const api = axios.create({ baseURL: '/api' });

// Attach the saved token to every request.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('opsboard_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Pull a readable message out of any failed request.
export const errorMessage = (err) =>
  err.response?.data?.message || (err.request ? 'Cannot reach the server. Is it running?' : err.message);

export default api;
