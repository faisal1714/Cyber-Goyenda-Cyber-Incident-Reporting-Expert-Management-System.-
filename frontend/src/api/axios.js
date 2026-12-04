import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5050/api',
});

// Attach the correct token depending on which area of the app is calling.
api.interceptors.request.use((config) => {
  const url = config.url || '';
  let token;
  if (url.startsWith('/admin')) token = localStorage.getItem('cg_admin_token');
  else if (url.startsWith('/expert/') || url === '/auth/expert-login') {
    token = localStorage.getItem('cg_expert_token');
  } else token = localStorage.getItem('cg_user_token');

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
