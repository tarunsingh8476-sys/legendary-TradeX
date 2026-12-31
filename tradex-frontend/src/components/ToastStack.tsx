import { useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useMarket } from '../context/MarketContext';
import type { AppNotification } from '../types/api';

export function ToastStack() {
  const { notifications } = useMarket();
  const [visibleToasts, setVisibleToasts] = useState<AppNotification[]>([]);
  const seenIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (notifications.length === 0) return;
    const newest = notifications[0];
    if (!newest || seenIdsRef.current.has(newest.id)) return;

    seenIdsRef.current.add(newest.id);
    setVisibleToasts((prev) => [newest, ...prev].slice(0, 3));

    const timer = window.setTimeout(() => {
      setVisibleToasts((prev) => prev.filter((item) => item.id !== newest.id));
    }, 4200);

    return () => window.clearTimeout(timer);
  }, [notifications]);

  if (visibleToasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0"
    >
      {visibleToasts.map((toast) => {
        const isSuccess = toast.severity === 'success';
        const isError = toast.severity === 'error';
        return (
          <div
            key={toast.id}
            className="animate-toast card-elevated pointer-events-auto flex items-start gap-3 p-3.5 shadow-2xl"
          >
            <span
              className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                isSuccess
                  ? 'bg-emerald-50 text-emerald-600'
                  : isError
                    ? 'bg-rose-50 text-rose-600'
                    : 'bg-indigo-50 text-indigo-600'
              }`}
            >
              {isSuccess ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : isError ? (
                <AlertCircle className="h-4 w-4" />
              ) : (
                <Info className="h-4 w-4" />
              )}
            </span>

            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-slate-900">{toast.title}</p>
              <p className="mt-0.5 text-xs text-slate-600 line-clamp-2">{toast.message}</p>
            </div>

            <button
              type="button"
              onClick={() =>
                setVisibleToasts((prev) => prev.filter((item) => item.id !== toast.id))
              }
              className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
