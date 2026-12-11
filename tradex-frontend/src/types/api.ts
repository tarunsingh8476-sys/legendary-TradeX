export type Role = 'ROLE_USER' | 'ROLE_ADMIN';

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  timestamp: string;
}

export interface AuthResponse {
  accessToken: string | null;
  refreshToken: string | null;
  userId: number;
  email: string;
  fullName: string;
  role: Role;
  authProvider?: string;
  emailVerified?: boolean;
  verificationRequired?: boolean;
}

export interface UserProfile {
  id: number;
  email: string;
  fullName: string;
  role: Role;
  authProvider?: string;
  emailVerified?: boolean;
  createdAt?: string;
}

export interface PublicAuthConfig {
  googleEnabled: boolean;
  googleClientId: string;
  recaptchaEnabled: boolean;
  recaptchaSiteKey: string;
  otpResendCooldownSeconds: number;
}

export interface LoginPayload {
  email: string;
  password: string;
  recaptchaToken?: string;
}

export interface RegisterPayload {
  fullName: string;
  email: string;
  password: string;
  recaptchaToken?: string;
}

export interface VerifyOtpPayload {
  email: string;
  otp: string;
  recaptchaToken?: string;
}

export interface ResendOtpPayload {
  email: string;
  recaptchaToken?: string;
}

export interface GoogleAuthPayload {
  idToken: string;
  recaptchaToken?: string;
}
