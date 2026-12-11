import React, { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AlertCircle, Loader2, ShieldCheck, UserPlus } from 'lucide-react';
import { extractErrorMessage } from '../api/client';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import { Navbar } from '../components/Navbar';
import { OtpVerificationForm } from '../components/OtpVerificationForm';
import { useAuth } from '../context/AuthContext';
import { executeRecaptcha } from '../utils/recaptcha';

export function RegisterPage() {
  const { isAuthenticated, authConfig, register, verifyOtp, resendOtp, googleLogin } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState<'form' | 'otp'>('form');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);

    if (!fullName.trim()) {
      setError('Full name is required.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const recaptchaToken = await executeRecaptcha(
        authConfig.recaptchaEnabled,
        authConfig.recaptchaSiteKey,
        'register'
      );
      const authData = await register({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        recaptchaToken,
      });

      if (authData.verificationRequired) {
        setEmail(authData.email);
        setStep('otp');
        setCooldown(authConfig.otpResendCooldownSeconds || 60);
        setInfoMessage(`We sent a 6-digit verification code to ${authData.email}.`);
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Registration failed. Please check your details.'));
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
      setInfoMessage(`A fresh 6-digit OTP was sent to ${email.trim()}.`);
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
      setError(extractErrorMessage(err, 'Google Sign-Up failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-14">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          {step === 'form' ? (
            <>
              <div className="mb-6">
                <h1 className="text-2xl font-bold text-slate-900">Create TradeX Account</h1>
                <p className="mt-1 text-sm text-slate-600">
                  Get <span className="font-semibold text-emerald-600">₹1,00,000 virtual cash</span>{' '}
                  automatically to practice trading.
                </p>
              </div>

              {error && (
                <div className="mb-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleRegisterSubmit} className="space-y-4">
                <div>
                  <label htmlFor="fullName" className="block text-sm font-medium text-slate-700">
                    Full Name
                  </label>
                  <input
                    id="fullName"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Tarun Sharma"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                  />
                </div>

                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-slate-700">
                    Email Address
                  </label>
                  <input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student@tradex.com"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                  />
                </div>

                <div>
                  <label htmlFor="password" className="block text-sm font-medium text-slate-700">
                    Password (min. 6 characters)
                  </label>
                  <input
                    id="password"
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Sending verification OTP...
                    </>
                  ) : (
                    <>
                      <UserPlus className="h-4 w-4" />
                      Open Free Account
                    </>
                  )}
                </button>
              </form>

              <div className="my-5 flex items-center gap-3">
                <div className="h-px flex-1 bg-slate-200" />
                <span className="text-xs font-medium uppercase tracking-wider text-slate-400">Or</span>
                <div className="h-px flex-1 bg-slate-200" />
              </div>

              <GoogleSignInButton
                enabled={authConfig.googleEnabled}
                clientId={authConfig.googleClientId}
                text="signup_with"
                disabled={submitting}
                onCredential={handleGoogleCredential}
                onError={(msg) => setError(msg)}
              />
            </>
          ) : (
            <OtpVerificationForm
              title="Verify your email"
              subtitle={
                <>
                  Enter the 6-digit OTP sent to <span className="font-semibold text-slate-900">{email}</span>.
                </>
              }
              submitLabel="Verify & Activate Account"
              backLabel="Change email"
              otp={otp}
              onOtpChange={setOtp}
              onSubmit={handleOtpSubmit}
              onResend={handleResendOtp}
              onBack={() => {
                setStep('form');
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
            <div className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
              <span>Protected by Google reCAPTCHA v3</span>
            </div>
          )}

          <p className="mt-6 text-center text-sm text-slate-600">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-orange-600 hover:underline">
              Sign in here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
