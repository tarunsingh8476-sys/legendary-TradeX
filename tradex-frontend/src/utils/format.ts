export function formatINR(value: number | null | undefined, withSign = false): string {
  const num = Number(value ?? 0);
  const absFormatted = Math.abs(num).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (num < 0) return `-₹${absFormatted}`;
  if (withSign && num > 0) return `+₹${absFormatted}`;
  return `₹${absFormatted}`;
}

export function formatPercent(value: number | null | undefined, withSign = true): string {
  const num = Number(value ?? 0);
  const fixed = Math.abs(num).toFixed(2);
  if (num < 0) return `-${fixed}%`;
  if (withSign && num > 0) return `+${fixed}%`;
  return `${fixed}%`;
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatShortTime(date: Date = new Date()): string {
  return date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

export function pnlColorClass(value: number | null | undefined): string {
  const num = Number(value ?? 0);
  if (num > 0) return 'text-emerald-600';
  if (num < 0) return 'text-rose-600';
  return 'text-slate-600';
}

export function createIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `tradex-${crypto.randomUUID()}`;
  }
  return `tradex-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
