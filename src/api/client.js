import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

// Attach the JWT to every request automatically once logged in
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('lbs_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// If the token expires or is invalid, the API returns 401 — log the user out
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('lbs_token');
      localStorage.removeItem('lbs_user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
