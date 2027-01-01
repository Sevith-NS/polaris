/** How far a series moved from its first point to its last, in percent. Null when it has no two points or starts at 0. */
export function changeOver(points: number[] | null | undefined): number | null {
  if (!points || points.length < 2 || !points[0]) return null;
  return (points[points.length - 1] / points[0] - 1) * 100;
}

/**
 * Static inline-SVG sparkline (no animation — motion serves state only).
 * Green when the last close >= the first, red otherwise. Renders nothing
 * for fewer than 2 points. Hidden from screen readers unless `label` says what
 * it shows, because the number beside it usually does. `className` sets the size.
 */
export default function Sparkline({ data, label, className = 'h-10 w-full' }: {
  data: number[] | null | undefined; label?: string; className?: string;
}) {
  if (!data || data.length < 2) return null;

  const W = 100;
  const H = 32;
  const PAD = 2;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1; // flat series -> horizontal mid-line

  const points = data
    .map((v, i) => {
      const x = (i / (data.length - 1)) * W;
      const y = PAD + (1 - (v - min) / range) * (H - PAD * 2);
      return `${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join(' ');

  const up = data[data.length - 1] >= data[0];

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
      className={className}
    >
      <polyline
        points={points}
        fill="none"
        className={up ? 'stroke-up' : 'stroke-down'}
        strokeWidth={1.5}
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
