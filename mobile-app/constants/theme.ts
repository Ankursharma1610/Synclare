import { Platform } from 'react-native';

export const Colors = {
  // Primary palette
  primary: '#3B82F6',
  primaryLight: '#60A5FA',
  primaryDark: '#2563EB',
  accent: '#06B6D4',
  accentLight: '#22D3EE',

  // Backgrounds
  bg: '#0A0E1A',
  bgCard: '#111827',
  bgElevated: '#1F2937',
  bgGlass: 'rgba(17, 24, 39, 0.8)',
  bgInput: '#1E293B',

  // Text
  text: '#F1F5F9',
  textSecondary: '#94A3B8',
  textMuted: '#64748B',
  textInverse: '#0F172A',

  // Status
  success: '#10B981',
  successLight: '#34D399',
  warning: '#F59E0B',
  warningLight: '#FBBF24',
  danger: '#EF4444',
  dangerLight: '#F87171',

  // Borders
  border: '#1E293B',
  borderLight: '#334155',
  borderFocus: '#3B82F6',

  // Ride types
  bike: '#8B5CF6',
  auto: '#F59E0B',
  cab: '#3B82F6',

  // Gradients (as arrays for LinearGradient)
  gradientPrimary: ['#3B82F6', '#06B6D4'] as const,
  gradientDark: ['#0A0E1A', '#1E293B'] as const,
  gradientCard: ['#111827', '#1F2937'] as const,
  gradientSuccess: ['#10B981', '#06B6D4'] as const,
  gradientDanger: ['#EF4444', '#F97316'] as const,
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 48,
};

export const BorderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  full: 9999,
};

export const FontSize = {
  xs: 11,
  sm: 13,
  md: 15,
  lg: 17,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  display: 40,
};

export const Shadows = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4.65,
    elevation: 4,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.44,
    shadowRadius: 10.32,
    elevation: 8,
  },
  glow: {
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 6,
  },
};

// Platform specific API URLs (can be overridden via Expo env vars).
const LOCALHOST = Platform.OS === 'android' ? '10.0.2.2' : 'localhost';
const DEFAULT_BASE_URL = `http://${LOCALHOST}:3001`;
const BASE_URL = process.env.EXPO_PUBLIC_API_URL || DEFAULT_BASE_URL;
const SOCKET_BASE_URL = process.env.EXPO_PUBLIC_SOCKET_URL || DEFAULT_BASE_URL;

export const API_URL = `${BASE_URL}/api`;
export const SOCKET_URL = SOCKET_BASE_URL;
