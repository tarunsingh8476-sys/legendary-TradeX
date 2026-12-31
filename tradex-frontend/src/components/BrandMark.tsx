interface BrandMarkProps {
  size?: number;
  className?: string;
}

export function BrandMark({ size = 38, className = '' }: BrandMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="tradexBrandGrad" x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="var(--btn-from)" />
          <stop offset="100%" stopColor="var(--btn-to)" />
        </linearGradient>
        <linearGradient id="tradexPrismHighlight" x1="10" y1="6" x2="32" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.04" />
        </linearGradient>
      </defs>

      {/* Precision chamfered octagon emblem */}
      <path
        d="M12.5 3.5H27.5L36.5 12.5V27.5L27.5 36.5H12.5L3.5 27.5V12.5L12.5 3.5Z"
        fill="url(#tradexBrandGrad)"
      />
      <path
        d="M12.9 4.5H27.1L35.5 12.9V27.1L27.1 35.5H12.9L4.5 27.1V12.9L12.9 4.5Z"
        stroke="url(#tradexPrismHighlight)"
        strokeWidth="1.25"
      />

      {/* Rising geometric market prism bars + precision apex arrow */}
      <rect x="10.5" y="22.5" width="4" height="7" rx="1.6" fill="var(--btn-text)" fillOpacity="0.55" />
      <rect x="17.2" y="17.5" width="4" height="12" rx="1.6" fill="var(--btn-text)" fillOpacity="0.82" />
      <rect x="24" y="12.5" width="4" height="17" rx="1.6" fill="var(--btn-text)" />
      <path
        d="M11 19L19.2 13L27.8 9.5M27.8 9.5L23.6 9.1M27.8 9.5L26.6 13.4"
        stroke="var(--btn-text)"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
