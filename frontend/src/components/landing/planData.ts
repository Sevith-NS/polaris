/**
 * The landing page's example plan. `price` only places the lines on the
 * illustrative chart and is never shown. The page shows how the API works each
 * level out for a buy (quant_models._solve_levels). ATR is the typical daily range.
 */
export const LEVELS = [
  { key: 't2', label: 'Target 2', price: 3023.8, rule: 'Target 1, extended', note: 'by trend' },
  { key: 't1', label: 'Target 1', price: 2963.0, rule: 'A multiple of daily range', note: 'ATR' },
  { key: 'entry', label: 'Entry', price: 2902.0, rule: 'Near the last price', note: 'limit' },
  { key: 'stop', label: 'Stop', price: 2861.4, rule: 'Below the recent low', note: 'ATR' },
] as const;

export const LAST_PRICE = 2914.5;

export type Candle = { open: number; high: number; low: number; close: number };

/** Seeded so the server and the browser draw the same chart. */
function lcg(seed: number) {
  let s = seed;
  return () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
}

export const CANDLES: Candle[] = (() => {
  const rand = lcg(7);
  const count = 48;
  const out: Candle[] = [];
  let prev = 2872;
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const drift = 2872 + 42 * t + 14 * Math.sin(t * Math.PI * 3.2);
    const close = i === count - 1 ? LAST_PRICE : drift + (rand() - 0.5) * 18;
    const open = prev;
    out.push({
      open,
      close,
      high: Math.max(open, close) + rand() * 7,
      low: Math.min(open, close) - rand() * 7,
    });
    prev = close;
  }
  return out;
})();
