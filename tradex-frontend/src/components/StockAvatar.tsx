interface StockAvatarProps {
  symbol: string;
  sector?: string;
  size?: 'sm' | 'md' | 'lg';
}

interface SectorStyle {
  shapeClass: string;
  bg: string;
  glyph: string;
}

const SECTOR_STYLES: Record<string, SectorStyle> = {
  energy: {
    shapeClass: 'shape-hex',
    bg: 'linear-gradient(135deg, #f59e0b 0%, #ea580c 100%)',
    glyph: '◆',
  },
  banking: {
    shapeClass: 'shape-shield',
    bg: 'linear-gradient(135deg, #2563eb 0%, #4f46e5 100%)',
    glyph: '▲',
  },
  finance: {
    shapeClass: 'shape-shield',
    bg: 'linear-gradient(135deg, #0284c7 0%, #4338ca 100%)',
    glyph: '▲',
  },
  it: {
    shapeClass: 'shape-chamfer',
    bg: 'linear-gradient(135deg, #7c3aed 0%, #06b6d4 100%)',
    glyph: '✦',
  },
  fmcg: {
    shapeClass: 'rounded-[36%]',
    bg: 'linear-gradient(135deg, #10b981 0%, #0d9488 100%)',
    glyph: '●',
  },
  auto: {
    shapeClass: 'shape-octagon',
    bg: 'linear-gradient(135deg, #e11d48 0%, #f97316 100%)',
    glyph: '⬡',
  },
  telecom: {
    shapeClass: 'rounded-full',
    bg: 'linear-gradient(135deg, #ec4899 0%, #8b5cf6 100%)',
    glyph: '◎',
  },
  pharma: {
    shapeClass: 'rounded-full',
    bg: 'linear-gradient(135deg, #14b8a6 0%, #3b82f6 100%)',
    glyph: '✚',
  },
};

const DEFAULT_STYLE: SectorStyle = {
  shapeClass: 'shape-chamfer',
  bg: 'linear-gradient(135deg, var(--btn-from) 0%, var(--btn-to) 100%)',
  glyph: '◆',
};

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'h-8 w-8 text-[10px]',
  md: 'h-10 w-10 text-xs',
  lg: 'h-12 w-12 text-sm',
};

export function StockAvatar({ symbol, sector = '', size = 'md' }: StockAvatarProps) {
  const clean = (symbol || 'TX').toUpperCase();
  const monogram = clean.length >= 2 ? clean.slice(0, 2) : clean;
  const style = SECTOR_STYLES[sector.toLowerCase()] || DEFAULT_STYLE;

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center font-mono font-extrabold tracking-tight text-white shadow-sm ${SIZE_CLASSES[size]} ${style.shapeClass}`}
      style={{ background: style.bg }}
      aria-hidden="true"
    >
      <span>{monogram}</span>
    </div>
  );
}
