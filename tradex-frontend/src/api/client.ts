import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import type { ApiResponse, AuthResponse } from '../types/api';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor: automatically attach Bearer JWT token
apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = localStorage.getItem('tradex_access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

interface RetryableRequest extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

// Response interceptor: automatically refresh expired access token on 401
apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryableRequest | undefined;

    const isPublicAuthRequest =
      originalRequest?.url?.includes('/auth/') && !originalRequest?.url?.includes('/auth/me');

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !isPublicAuthRequest
    ) {
      const refreshToken = localStorage.getItem('tradex_refresh_token');
      if (refreshToken) {
        originalRequest._retry = true;
        try {
          const res = await axios.post<ApiResponse<AuthResponse>>(
            `${API_BASE_URL}/auth/refresh`,
            { refreshToken }
          );
          const newAccessToken = res.data.data.accessToken;
          if (!newAccessToken) {
            throw new Error('Missing access token in refresh response');
          }
          localStorage.setItem('tradex_access_token', newAccessToken);
          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
          return apiClient(originalRequest);
        } catch {
          localStorage.removeItem('tradex_access_token');
          localStorage.removeItem('tradex_refresh_token');
        }
      }
    }

    return Promise.reject(error);
  }
);

export function extractErrorMessage(err: unknown, fallback = 'Something went wrong'): string {
  if (axios.isAxiosError(err)) {
    if (!err.response) {
      return 'Cannot reach the TradeX backend server right now. If it is waking up on a free host, wait ~30 seconds and try again.';
    }
    const data = err.response.data as ApiResponse<Record<string, string>> | undefined;
    if (data?.data && typeof data.data === 'object') {
      const firstFieldError = Object.values(data.data)[0];
      if (firstFieldError) return firstFieldError;
    }
    if (data?.message) return data.message;
  }
  return fallback;
}
