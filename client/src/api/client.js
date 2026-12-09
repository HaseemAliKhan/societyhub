import axios from 'axios';

const api = axios.create({ baseURL: '/api' });

// Attach the JWT to every request if the user is logged in
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Turns an axios error into a readable message
export const errorMessage = (err) =>
  err.response?.data?.message || 'Cannot reach the server. Please try again.';

export default api;