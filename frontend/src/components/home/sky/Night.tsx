import { memo } from 'react';
import { scatter } from '@/lib/sky';
import { horizonAt, type Arc } from './Horizon';

// Many faint ones and a few brighter ones, as on a clear night. One path each, so hundreds of stars cost four elements.
const GRAINS = [{ width: 1.1, opacity: 0.4, upTo: 0.6 }, { width: 1.4, opacity: 0.55, upTo: 0.87 }, { width: 1.8, opacity: 0.68, upTo: 0.97 }, { width: 2.3, opacity: 0.85, upTo: 1 }];

/** A place where no faint star may be, in the pixels of the sky. */
export type Box = { left: number; right: number; top: number; bottom: number };

/**
 * The night over the horizon. Its faint stars mean nothing, so they keep clear of
 * everything that does. `above` is how far it reaches up, behind what's over the sky.
 */
export const Night = memo(function Night({ width, arc, above, beside, taken }: {
  width: number; arc: Arc; above: number; beside: number; taken: Box[];
}) {
  const [wide, tall] = [width + 2 * beside, above + arc.y];
  const spots = Array.from({ length: Math.round((wide * tall) / 900) }, (_, i) => ({ i, x: scatter(`x${i}`) * wide - beside, y: scatter(`y${i}`) * tall - above }))
    .filter(({ i, x, y }) => {
      const across = (x + beside) / wide + (y + above) / tall - 1; // 0 in the middle of the Milky Way
      const edge = Math.min(1, (x + beside) / beside, (width + beside - x) / beside, (y + above) / 160);
      return y < horizonAt(x, arc) - 4 && scatter(`d${i}`) < edge * (0.25 + 0.65 * Math.exp(-((across / 0.2) ** 2)))
        && !taken.some((b) => x > b.left && x < b.right && y > b.top && y < b.bottom);
    });
  return (
    <div aria-hidden="true" className="pointer-events-none absolute -z-10" style={{ left: -beside, top: -above, width: wide, height: tall }}>
      <div className="sky-milky absolute inset-0" />
      <svg width={wide} height={tall} viewBox={`${-beside} ${-above} ${wide} ${tall}`} fill="none" className="absolute inset-0">
        {GRAINS.map((grain, g) => (
          <path key={grain.width} strokeLinecap="round" strokeWidth={grain.width} strokeOpacity={grain.opacity} className="stroke-fg"
                d={spots.filter(({ i }) => { const size = scatter(`s${i}`); return size <= grain.upTo && size > (GRAINS[g - 1]?.upTo ?? -1); }).map(({ x, y }) => `M${x.toFixed(1)} ${y.toFixed(1)}h.01`).join('')} />
        ))}
      </svg>
    </div>
  );
});
