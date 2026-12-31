import React, { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { AlertCircle, Loader2, Lock, LogIn, ShieldCheck, Sparkles, TrendingUp } from 'lucide-react';
import { extractErrorMessage } from '../api/client';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import { Navbar } from '../components/Navbar';
import { OtpVerificationForm } from '../components/OtpVerificationForm';
import { useAuth } from '../context/AuthContext';
import { executeRecaptcha } from '../utils/recaptcha';

export function LoginPage() {
  const { isAuthenticated, authConfig, login, verifyOtp, resendOtp, googleLogin } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [needsOtpVerification, setNeedsOtpVerification] = useState(false);
  const [otp, setOtp] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);

    if (!email.trim() || !password) {
      setError('Please enter both email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const recaptchaToken = await executeRecaptcha(
        authConfig.recaptchaEnabled,
        authConfig.recaptchaSiteKey,
        'login'
      );
      await login({
        email: email.trim(),
        password,
        recaptchaToken,
      });
      navigate('/dashboard');
    } catch (err) {
      const message = extractErrorMessage(err, 'Invalid email or password.');
      if (axios.isAxiosError(err) && err.response?.status === 403 && message.toLowerCase().includes('not verified')) {
        setNeedsOtpVerification(true);
      }
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);

    const cleanedOtp = otp.trim();
    if (!/^\d{6}$/.test(cleanedOtp)) {
      setError('Please enter a valid 6-digit numeric OTP.');
      return;
    }

    setSubmitting(true);
    try {
      const recaptchaToken = await executeRecaptcha(
        authConfig.recaptchaEnabled,
        authConfig.recaptchaSiteKey,
        'verify_otp'
      );
      await verifyOtp({
        email: email.trim(),
        otp: cleanedOtp,
        recaptchaToken,
      });
      navigate('/dashboard');
    } catch (err) {
      setError(extractErrorMessage(err, 'OTP verification failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (cooldown > 0 || submitting) return;
    setError(null);
    setInfoMessage(null);
    setSubmitting(true);

    try {
      const recaptchaToken = await executeRecaptcha(
        authConfig.recaptchaEnabled,
        authConfig.recaptchaSiteKey,
        'resend_otp'
      );
      await resendOtp({ email: email.trim(), recaptchaToken });
      setCooldown(authConfig.otpResendCooldownSeconds || 60);
      setInfoMessage(`A new 6-digit OTP was sent to ${email.trim()}.`);
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not resend OTP right now.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleCredential = async (idToken: string) => {
    setError(null);
    setInfoMessage(null);
    setSubmitting(true);
    try {
      const recaptchaToken = await executeRecaptcha(
        authConfig.recaptchaEnabled,
        authConfig.recaptchaSiteKey,
        'google_auth'
      );
      await googleLogin({ idToken, recaptchaToken });
      navigate('/dashboard');
    } catch (err) {
      setError(extractErrorMessage(err, 'Google Sign-In failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen">
      <Navbar />

      <main className="mx-auto max-w-lg px-4 py-10 sm:py-14">
        {/* Signature Indigo Hero Card Header */}
        <header className="hero-gradient hero-mesh mb-5 overflow-hidden rounded-3xl p-6 text-white">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-white">
              <Sparkles className="h-3 w-3 text-amber-300" />
              TradeX Workspace
            </span>
            <span className="keep-white inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs font-bold text-slate-900">
              <Lock className="h-3 w-3 text-indigo-600" />
              Encrypted Sign-In
            </span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight">Welcome Back</h1>
          <p className="mt-1 text-sm text-white/85">
            Sign in to access your simulated portfolio, live market pulse, and AI copilot.
          </p>
        </header>

        <section className="card-elevated p-7 sm:p-8">
          {!needsOtpVerification ? (
            <>
              {error && (
                <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm font-medium text-red-700">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label htmlFor="email" className="block text-sm font-semibold text-slate-800">
                    Email Address <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student@tradex.com"
                    className="input-refined mt-1.5"
                  />
                </div>

                <div>
                  <label htmlFor="password" className="block text-sm font-semibold text-slate-800">
                    Password <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="input-refined mt-1.5"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary-gradient mt-2 w-full px-4 py-3 text-sm"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Signing in...
                    </>
                  ) : (
                    <>
                      <LogIn className="h-4 w-4" />
                      Sign In to TradeX
                    </>
                  )}
                </button>
              </form>

              {authConfig.googleEnabled && (
                <>
                  <div className="my-5 flex items-center gap-3">
                    <div className="h-px flex-1 bg-slate-200" />
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Or</span>
                    <div className="h-px flex-1 bg-slate-200" />
                  </div>

                  <GoogleSignInButton
                    enabled={authConfig.googleEnabled}
                    clientId={authConfig.googleClientId}
                    text="continue_with"
                    disabled={submitting}
                    onCredential={handleGoogleCredential}
                    onError={(msg) => setError(msg)}
                  />
                </>
              )}
            </>
          ) : (
            <OtpVerificationForm
              title="Email Verification Required"
              subtitle={
                <>
                  Verify <span className="font-semibold text-slate-900">{email}</span> with the 6-digit OTP to finish signing in.
                </>
              }
              submitLabel="Verify & Login"
              backLabel="Back to Login"
              otp={otp}
              onOtpChange={setOtp}
              onSubmit={handleOtpSubmit}
              onResend={handleResendOtp}
              onBack={() => {
                setNeedsOtpVerification(false);
                setOtp('');
                setError(null);
                setInfoMessage(null);
              }}
              cooldown={cooldown}
              submitting={submitting}
              error={error}
              infoMessage={infoMessage}
            />
          )}

          {authConfig.recaptchaEnabled && (
            <div className="mt-5 flex items-center justify-center gap-1.5 text-[11px] font-medium text-slate-400">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
              <span>Protected by Google reCAPTCHA v3</span>
            </div>
          )}

          <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-5 text-sm">
            <span className="text-slate-500">New to TradeX?</span>
            <Link
              to="/register"
              className="inline-flex items-center gap-1 font-bold text-indigo-600 hover:text-indigo-700 hover:underline"
            >
              <TrendingUp className="h-3.5 w-3.5" />
              Open free account
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
