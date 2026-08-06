import { API_URL } from '../constants/theme';

let authToken: string | null = null;

export function setAuthToken(token: string | null) {
  authToken = token;
}

async function request(endpoint: string, options: RequestInit = {}) {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  let response: Response;
  try {
    response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers,
    });
  } catch {
    throw new Error(`Network error. Check backend and API URL: ${API_URL}`);
  }

  const raw = await response.text();
  let data: any = null;
  if (raw) {
    try {
      data = JSON.parse(raw);
    } catch {
      if (response.ok) {
        throw new Error(`Invalid response from server. Expected JSON at ${endpoint}`);
      }
      throw new Error(`Request failed (${response.status})`);
    }
  }

  if (!response.ok) {
    throw new Error(data?.error || data?.message || `Request failed (${response.status})`);
  }

  return data;
}

// Auth
export const api = {
  auth: {
    sendOtp: (phone: string) => request('/auth/send-otp', { method: 'POST', body: JSON.stringify({ phone }) }),
    verifyOtp: (phone: string, code: string) => request('/auth/verify-otp', { method: 'POST', body: JSON.stringify({ phone, code }) }),
    refresh: (refreshToken: string) => request('/auth/refresh', { method: 'POST', body: JSON.stringify({ refreshToken }) }),
    me: () => request('/auth/me'),
  },
  user: {
    getProfile: () => request('/user/profile'),
    updateProfile: (data: any) => request('/user/profile', { method: 'PUT', body: JSON.stringify(data) }),
    completeOnboarding: (data: any) => request('/user/complete-onboarding', { method: 'POST', body: JSON.stringify(data) }),
    switchRole: () => request('/user/switch-role', { method: 'POST' }),
  },
  ride: {
    estimate: (data: any) => request('/ride/estimate', { method: 'POST', body: JSON.stringify(data) }),
    book: (data: any) => request('/ride/book', { method: 'POST', body: JSON.stringify(data) }),
    get: (id: string) => request(`/ride/${id}`),
    cancel: (id: string, reason?: string) => request(`/ride/${id}/cancel`, { method: 'POST', body: JSON.stringify({ reason }) }),
    history: (page = 1) => request(`/ride/history/list?page=${page}`),
  },
  driver: {
    register: (data: any) => request('/driver/register', { method: 'POST', body: JSON.stringify(data) }),
    goOnline: (lat?: number, lng?: number) => request('/driver/go-online', { method: 'POST', body: JSON.stringify({ lat, lng }) }),
    goOffline: () => request('/driver/go-offline', { method: 'POST' }),
    acceptRide: (rideId: string) => request(`/driver/accept-ride/${rideId}`, { method: 'POST' }),
    startRide: (rideId: string) => request(`/driver/start-ride/${rideId}`, { method: 'POST' }),
    completeRide: (rideId: string) => request(`/driver/complete-ride/${rideId}`, { method: 'POST' }),
    earnings: () => request('/driver/earnings'),
    pendingRides: () => request('/driver/pending-rides'),
    updateLocation: (lat: number, lng: number) => request('/driver/update-location', { method: 'POST', body: JSON.stringify({ lat, lng }) }),
  },
  payment: {
    process: (rideId: string, method: string) => request('/payment/process', { method: 'POST', body: JSON.stringify({ rideId, method }) }),
    wallet: () => request('/payment/wallet'),
  },
  admin: {
    analytics: () => request('/admin/analytics'),
    users: (page = 1) => request(`/admin/users?page=${page}`),
    rides: (page = 1, status?: string) => request(`/admin/rides?page=${page}${status ? `&status=${status}` : ''}`),
    approveDriver: (id: string) => request(`/admin/drivers/${id}/approve`, { method: 'POST' }),
  },
  // ==========================================
  // GURUGRAM ZONE & LOCATION APIs
  // ==========================================
  zone: {
    getZones: () => request('/zone/zones'),
    getHotspots: (lat: number, lng: number, radius: number = 3) =>
      request(`/zone/hotspots?lat=${lat}&lng=${lng}&radius=${radius}`),
    getMetroStations: () => request('/zone/metro-stations'),
    getCorporateLocations: () => request('/zone/corporate-locations'),
    getSuggestions: (lat: number, lng: number) =>
      request(`/zone/suggestions?lat=${lat}&lng=${lng}`),
    saveSavedLocation: (data: { label: string; name: string; lat: number; lng: number; address?: string }) =>
      request('/zone/saved-locations', { method: 'POST', body: JSON.stringify(data) }),
    getSavedLocations: () => request('/zone/saved-locations'),
    deleteSavedLocation: (id: string) =>
      request(`/zone/saved-locations/${id}`, { method: 'DELETE' }),
  },
  // ==========================================
  // SCHEDULED RIDES APIs
  // ==========================================
  schedule: {
    create: (data: {
      pickupAddress: string; dropAddress: string;
      pickupLat: number; pickupLng: number;
      dropLat: number; dropLng: number;
      rideType?: string; isBusiness?: boolean;
      scheduleTime: string; scheduleDays: string;
      isRecurring?: boolean;
    }) => request('/zone/schedule', { method: 'POST', body: JSON.stringify(data) }),
    list: () => request('/zone/schedule'),
    toggle: (id: string) => request(`/zone/schedule/${id}/toggle`, { method: 'POST' }),
    delete: (id: string) => request(`/zone/schedule/${id}`, { method: 'DELETE' }),
  },
};
