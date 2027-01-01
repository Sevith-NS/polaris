/** Small helpers for the pictures in Learn. All places are in pixels from the top left. */
export type XY = { x: number; y: number };

/** Tenths of a pixel, so the server and the browser draw exactly the same. */
export const tenth = (n: number) => Math.round(n * 10) / 10;

export const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/** An SVG path through the points. */
export const linePath = (points: XY[]) => `M${points.map((p) => `${tenth(p.x).toFixed(1)} ${tenth(p.y).toFixed(1)}`).join('L')}`;

/** The four-pointed star from the logo, around 0,0. `r` is about half its width. */
export const poleStar = (r: number) =>
  `M0 ${-r * 1.35}L${r * 0.14} ${-r * 0.14}L${r * 0.95} 0L${r * 0.14} ${r * 0.14}L0 ${r * 1.35}L${-r * 0.14} ${r * 0.14}L${-r * 0.95} 0L${-r * 0.14} ${-r * 0.14}Z`;

/** Faint background stars, always in the same places. x and y run from 0 to 1, and size is 0, 1, or 2. */
export const DUST = Array.from({ length: 420 }, (_, i) => {
  const roll = (salt: number) => { const v = Math.sin((i + 1) * 12.9898 + salt * 78.233) * 43758.5453; return v - Math.floor(v); };
  return { x: roll(1), y: roll(2), size: i % 3 };
});
