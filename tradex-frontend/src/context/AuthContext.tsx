import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiClient } from '../api/client';
import type {
  ApiResponse,
  AuthResponse,
  GoogleAuthPayload,
  LoginPayload,
  PublicAuthConfig,
  RegisterPayload,
  ResendOtpPayload,
  UserProfile,
  VerifyOtpPayload,
} from '../types/api';

const DEFAULT_AUTH_CONFIG: PublicAuthConfig = {
  googleEnabled: Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID),
  googleClientId: import.meta.env.VITE_GOOGLE_CLIENT_ID || '',
  recaptchaEnabled: Boolean(import.meta.env.VITE_RECAPTCHA_SITE_KEY),
  recaptchaSiteKey: import.meta.env.VITE_RECAPTCHA_SITE_KEY || '',
  otpResendCooldownSeconds: 60,
};

interface AuthContextValue {
  user: UserProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  authConfig: PublicAuthConfig;
  login: (payload: LoginPayload) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<AuthResponse>;
  verifyOtp: (payload: VerifyOtpPayload) => Promise<void>;
  resendOtp: (payload: ResendOtpPayload) => Promise<void>;
  googleLogin: (payload: GoogleAuthPayload) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [authConfig, setAuthConfig] = useState<PublicAuthConfig>(DEFAULT_AUTH_CONFIG);

  useEffect(() => {
    const loadConfig = async () => {
      try {
        const res = await apiClient.get<ApiResponse<PublicAuthConfig>>('/auth/config');
        const serverConfig = res.data.data;
        setAuthConfig({
          googleEnabled: serverConfig.googleEnabled || Boolean(DEFAULT_AUTH_CONFIG.googleClientId),
          googleClientId: serverConfig.googleClientId || DEFAULT_AUTH_CONFIG.googleClientId,
          recaptchaEnabled: serverConfig.recaptchaEnabled,
          recaptchaSiteKey: serverConfig.recaptchaSiteKey || DEFAULT_AUTH_CONFIG.recaptchaSiteKey,
          otpResendCooldownSeconds: serverConfig.otpResendCooldownSeconds || 60,
        });
      } catch {
        // Keep environment defaults if backend config cannot be fetched
      }
    };

    const initAuth = async () => {
      const token = localStorage.getItem('tradex_access_token');
      if (!token) {
        setIsLoading(false);
        return;
      }

      try {
        const res = await apiClient.get<ApiResponse<UserProfile>>('/auth/me');
        setUser(res.data.data);
      } catch {
        localStorage.removeItem('tradex_access_token');
        localStorage.removeItem('tradex_refresh_token');
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    };

    loadConfig();
    initAuth();
  }, []);

  const persistSession = (authData: AuthResponse) => {
    if (!authData.accessToken || !authData.refreshToken) {
      return;
    }
    localStorage.setItem('tradex_access_token', authData.accessToken);
    localStorage.setItem('tradex_refresh_token', authData.refreshToken);
    setUser({
      id: authData.userId,
      email: authData.email,
      fullName: authData.fullName,
      role: authData.role,
      authProvider: authData.authProvider,
      emailVerified: authData.emailVerified,
    });
  };

  const login = async (payload: LoginPayload) => {
    const res = await apiClient.post<ApiResponse<AuthResponse>>('/auth/login', payload);
    persistSession(res.data.data);
  };

  const register = async (payload: RegisterPayload): Promise<AuthResponse> => {
    const res = await apiClient.post<ApiResponse<AuthResponse>>('/auth/register', payload);
    const data = res.data.data;
    if (!data.verificationRequired && data.accessToken) {
      persistSession(data);
    }
    return data;
  };

  const verifyOtp = async (payload: VerifyOtpPayload) => {
    const res = await apiClient.post<ApiResponse<AuthResponse>>('/auth/verify-otp', payload);
    persistSession(res.data.data);
  };

  const resendOtp = async (payload: ResendOtpPayload) => {
    await apiClient.post<ApiResponse<void>>('/auth/resend-otp', payload);
  };

  const googleLogin = async (payload: GoogleAuthPayload) => {
    const res = await apiClient.post<ApiResponse<AuthResponse>>('/auth/google', payload);
    persistSession(res.data.data);
  };

  const logout = () => {
    localStorage.removeItem('tradex_access_token');
    localStorage.removeItem('tradex_refresh_token');
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isLoading,
        authConfig,
        login,
        register,
        verifyOtp,
        resendOtp,
        googleLogin,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
