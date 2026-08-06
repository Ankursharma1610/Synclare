import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

const api = axios.create({
  baseURL: API_URL,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('adminToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response.data,
  (error) => Promise.reject(error)
);

export const login = (email, password) => 
  api.post('/admin/login', { email, password });

export const getDashboard = () => api.get('/admin/dashboard');
export const getUsers = (params) => api.get('/admin/users', { params });
export const updateUserStatus = (id, isActive) => 
  api.put(`/admin/users/${id}/status`, { isActive });

export const getDrivers = (params) => api.get('/admin/drivers', { params });
export const approveDriver = (id) => api.put(`/admin/drivers/${id}/approve`);

export const getRides = (params) => api.get('/admin/rides', { params });

export const getCompanies = (params) => api.get('/admin/companies', { params });
export const approveCompany = (id) => api.put(`/admin/companies/${id}/approve`);

export const getAnalytics = (params) => api.get('/admin/analytics', { params });

export default api;
