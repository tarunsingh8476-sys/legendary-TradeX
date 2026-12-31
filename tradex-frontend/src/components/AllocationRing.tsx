interface AllocationRingProps {
  invested: number;
  cash: number;
  size?: number;
}

export function AllocationRing({ invested, cash, size = 104 }: AllocationRingProps) {
  const total = Math.max(invested + cash, 1);
  const investedPct = Math.min(100, Math.max(0, Math.round((invested / total) * 100)));
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (investedPct / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox="0 0 96 96" className="-rotate-90" aria-hidden="true">
        <circle
          cx="48"
          cy="48"
          r={radius}
          fill="none"
          stroke="var(--surface-muted)"
          strokeWidth="9"
        />
        <circle
          cx="48"
          cy="48"
          r={radius}
          fill="none"
          stroke="url(#allocRingGrad)"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="transition-all duration-500 ease-out"
        />
        <defs>
          <linearGradient id="allocRingGrad" x1="0" y1="0" x2="96" y2="96" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="var(--btn-from)" />
            <stop offset="100%" stopColor="var(--btn-to)" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-mono text-base font-extrabold text-slate-900">{investedPct}%</span>
        <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500">Equity</span>
      </div>
    </div>
  );
}
