import React, { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AlertCircle, Check, Loader2, ShieldCheck, Sparkles, UserPlus, Wallet } from 'lucide-react';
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
    <div className="min-h-screen">
      <Navbar />

      <main className="mx-auto max-w-lg px-4 py-10 sm:py-12">
        {/* Signature Indigo Hero Card Header */}
        <header className="hero-gradient mb-5 rounded-2xl p-6 text-white shadow-hero">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-indigo-100">
              <Sparkles className="h-3 w-3 text-amber-300" />
              Paper Trading Account
            </span>
            <span className="keep-white inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 font-mono text-xs font-bold text-slate-900">
              ₹1,00,000 Virtual Cash
            </span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight">Open Free TradeX Account</h1>
          <p className="mt-1 text-sm text-indigo-100/90">
            Zero real money required — start with virtual cash and live simulated stock ticks.
          </p>
        </header>

        <section className="card-elevated p-7 sm:p-8">
          {/* Progress Stepper (Mirroring Society Registration Aesthetic) */}
          <nav aria-label="Account setup progress" className="mb-6 flex items-center justify-between gap-2 border-b border-slate-100 pb-5">
            <div className={`flex items-center gap-2 text-xs font-semibold ${step === 'form' ? 'text-indigo-600' : 'text-emerald-600'}`}>
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                  step === 'form' ? 'bg-indigo-600 text-white' : 'bg-emerald-600 text-white'
                }`}
              >
                {step === 'otp' ? <Check className="h-3.5 w-3.5" /> : '1'}
              </span>
              <span>Account Details</span>
            </div>
            <div className="h-0.5 flex-1 bg-slate-200" />
            <div className={`flex items-center gap-2 text-xs font-semibold ${step === 'otp' ? 'text-indigo-600' : 'text-slate-400'}`}>
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full border text-xs font-bold ${
                  step === 'otp'
                    ? 'border-indigo-600 bg-indigo-600 text-white'
                    : 'border-slate-300 bg-slate-50 text-slate-500'
                }`}
              >
                2
              </span>
              <span>{step === 'otp' ? 'Verify OTP' : 'Start Trading'}</span>
            </div>
          </nav>

          {step === 'form' ? (
            <>
              {error && (
                <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm font-medium text-red-700">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleRegisterSubmit} className="space-y-4">
                <div>
                  <label htmlFor="fullName" className="block text-sm font-semibold text-slate-800">
                    Full Name <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="fullName"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Tarun Singh"
                    className="input-refined mt-1.5"
                  />
                </div>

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
                    Password <span className="text-xs font-normal text-slate-500">(min. 6 characters)</span>{' '}
                    <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="password"
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="input-refined mt-1.5"
                  />
                </div>

                {/* Virtual Wallet Welcome Summary Strip */}
                <div className="flex items-center justify-between rounded-xl border border-indigo-100 bg-indigo-50/70 px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-indigo-600 shadow-sm">
                      <Wallet className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900">Opening Virtual Bonus</p>
                      <p className="text-[11px] text-slate-500">Auto-credited via double-entry ledger</p>
                    </div>
                  </div>
                  <span className="font-mono text-sm font-extrabold text-emerald-700">₹1,00,000.00</span>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary-gradient w-full px-4 py-3 text-sm"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Creating account...
                    </>
                  ) : (
                    <>
                      <UserPlus className="h-4 w-4" />
                      Create Free Account &amp; Claim ₹1,00,000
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
                    text="signup_with"
                    disabled={submitting}
                    onCredential={handleGoogleCredential}
                    onError={(msg) => setError(msg)}
                  />
                </>
              )}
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
            <div className="mt-5 flex items-center justify-center gap-1.5 text-[11px] font-medium text-slate-400">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
              <span>Protected by Google reCAPTCHA v3</span>
            </div>
          )}

          <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-5 text-sm">
            <span className="text-slate-500">Already have an account?</span>
            <Link to="/login" className="font-bold text-indigo-600 hover:text-indigo-700 hover:underline">
              Sign in here
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
