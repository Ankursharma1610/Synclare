import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const API_URL = 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
  timeout: 10000,
});

api.interceptors.request.use(
  async (config) => {
    const token = await AsyncStorage.getItem('userToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const message = error.response?.data?.message || error.message || 'Something went wrong';
    return Promise.reject({ message });
  }
);

export const sendOTP = (phone) => api.post('/auth/send-otp', { phone });
export const verifyOTP = (phone, otp) => api.post('/auth/verify-otp', { phone, otp });

export const getProfile = () => api.get('/users/profile');
export const updateProfile = (data) => api.put('/users/profile', data);
export const switchRole = (role) => api.post('/users/switch-role', { role });

export const estimateFare = (data) => api.post('/rides/estimate', data);
export const bookRide = (data) => api.post('/rides/book', data);
export const getRideStatus = (rideId) => api.get(`/rides/status/${rideId}`);
export const cancelRide = (data) => api.post('/rides/cancel', data);
export const getRideHistory = () => api.get('/rides/history');

export const goOnline = (data) => api.post('/drivers/go-online', data);
export const goOffline = () => api.post('/drivers/go-offline');
export const acceptRide = (rideId) => api.post('/drivers/accept-ride', { rideId });
export const rejectRide = (rideId) => api.post('/drivers/reject-ride', { rideId });
export const startRide = (rideId) => api.post('/drivers/start-ride', { rideId });
export const completeRide = (data) => api.post('/drivers/complete-ride', data);
export const getEarnings = (period) => api.get(`/drivers/earnings?period=${period}`);
export const addVehicle = (data) => api.post('/drivers/vehicle', data);
export const getVehicles = () => api.get('/drivers/vehicles');

export const createPaymentOrder = (data) => api.post('/payments/create-order', data);
export const verifyPayment = (data) => api.post('/payments/verify', data);
export const getWallet = () => api.get('/payments/wallet');
export const addToWallet = (amount) => api.post('/payments/wallet/add', { amount });

export const registerCompany = (data) => api.post('/corporate/register', data);
export const getCompanyProfile = () => api.get('/corporate/profile');
export const getCompanyRides = () => api.get('/corporate/rides');
export const getCompanyInvoice = (month, year) => api.get(`/corporate/invoice?month=${month}&year=${year}`);

export default api;
