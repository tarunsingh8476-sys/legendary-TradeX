interface SparklineProps {
  values: number[];
  positive: boolean;
  width?: number;
  height?: number;
}

export function Sparkline({
  values,
  positive,
  width = 96,
  height = 28,
}: SparklineProps) {
  const stroke = positive ? '#10b981' : '#f43f5e';
  const fill = positive ? 'rgba(16, 185, 129, 0.16)' : 'rgba(244, 63, 94, 0.16)';

  const points = values.length >= 2 ? values : [1, positive ? 1.01 : 0.99];
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const padY = 3;
  const usableH = height - padY * 2;

  const coords = points.map((v, i) => {
    const x = (i / Math.max(points.length - 1, 1)) * width;
    const y = padY + usableH - ((v - min) / span) * usableH;
    return [x, y] as const;
  });

  const linePath = coords
    .map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L${width} ${height} L0 ${height} Z`;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="overflow-visible"
      aria-hidden="true"
    >
      <path d={areaPath} fill={fill} />
      <path
        d={linePath}
        fill="none"
        stroke={stroke}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
