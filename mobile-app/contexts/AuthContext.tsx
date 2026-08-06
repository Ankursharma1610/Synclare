import React, { createContext, useContext, useState, useCallback, ReactNode, useEffect } from 'react';
import { api, setAuthToken } from '../services/api';

interface User {
  id: string;
  phone: string;
  name: string;
  email?: string;
  role: string;
  activeRole: string;
  accountType: string;
  avatarUrl?: string;
  isDriver?: boolean;
  isDriverApproved?: boolean;
  isCorporate?: boolean;
  driver?: any;
  corporate?: any;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (phone: string, otp: string) => Promise<{ isNewUser: boolean }>;
  logout: () => void;
  completeOnboarding: (data: any) => Promise<void>;
  switchRole: () => Promise<void>;
  refreshUser: () => Promise<void>;
  updateUser: (data: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const login = useCallback(async (phone: string, otp: string) => {
    setIsLoading(true);
    try {
      const result = await api.auth.verifyOtp(phone, otp);
      setAuthToken(result.accessToken);
      setUser(result.user);
      return { isNewUser: result.isNewUser };
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    setAuthToken(null);
    setUser(null);
  }, []);

  const completeOnboarding = useCallback(async (data: any) => {
    await api.user.completeOnboarding(data);
    const profile = await api.auth.me();
    setUser(profile);
  }, []);

  const switchRole = useCallback(async () => {
    const result = await api.user.switchRole();
    setUser(prev => prev ? { ...prev, activeRole: result.activeRole } : prev);
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const profile = await api.auth.me();
      setUser(profile);
    } catch {
      // Token expired
      logout();
    }
  }, [logout]);

  const updateUser = useCallback((data: Partial<User>) => {
    setUser(prev => prev ? { ...prev, ...data } : prev);
  }, []);

  return (
    <AuthContext.Provider value={{
      user,
      isAuthenticated: !!user,
      isLoading,
      login,
      logout,
      completeOnboarding,
      switchRole,
      refreshUser,
      updateUser,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
