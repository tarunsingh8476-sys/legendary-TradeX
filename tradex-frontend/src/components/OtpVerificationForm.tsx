import React from 'react';
import { AlertCircle, CheckCircle2, Loader2, MailCheck, RefreshCw } from 'lucide-react';

interface OtpVerificationFormProps {
  title: string;
  subtitle: React.ReactNode;
  submitLabel: string;
  backLabel: string;
  otp: string;
  onOtpChange: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onResend: () => void;
  onBack: () => void;
  cooldown: number;
  submitting: boolean;
  error: string | null;
  infoMessage: string | null;
}

export function OtpVerificationForm({
  title,
  subtitle,
  submitLabel,
  backLabel,
  otp,
  onOtpChange,
  onSubmit,
  onResend,
  onBack,
  cooldown,
  submitting,
  error,
  infoMessage,
}: OtpVerificationFormProps) {
  return (
    <>
      <div className="mb-6">
        <div className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
          <MailCheck className="h-6 w-6" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
        <p className="mt-1 text-sm text-slate-600">{subtitle}</p>
      </div>

      {infoMessage && (
        <div className="mb-4 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{infoMessage}</span>
        </div>
      )}

      {error && (
        <div className="mb-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label htmlFor="otp-code" className="block text-sm font-medium text-slate-700">
            6-Digit OTP Code
          </label>
          <input
            id="otp-code"
            type="text"
            inputMode="numeric"
            maxLength={6}
            required
            value={otp}
            onChange={(e) => onOtpChange(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="123456"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-center font-mono text-lg tracking-[0.4em] text-slate-900 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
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
              Verifying OTP...
            </>
          ) : (
            <>
              <MailCheck className="h-4 w-4" />
              {submitLabel}
            </>
          )}
        </button>
      </form>

      <div className="mt-4 flex items-center justify-between text-xs text-slate-600">
        <button
          type="button"
          onClick={onResend}
          disabled={cooldown > 0 || submitting}
          className="inline-flex items-center gap-1.5 font-semibold text-orange-600 hover:underline disabled:cursor-not-allowed disabled:text-slate-400"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          {cooldown > 0 ? `Resend OTP in ${cooldown}s` : 'Resend OTP'}
        </button>

        <button
          type="button"
          onClick={onBack}
          className="font-medium text-slate-500 hover:text-slate-800"
        >
          {backLabel}
        </button>
      </div>
    </>
  );
}
