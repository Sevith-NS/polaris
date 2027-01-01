// Shared formatting + palette helpers for the intelligence panels.
import { formatMoney, formatNumber, UNAVAILABLE } from '@/lib/format';

export const fmtPrice = (val: number | null | undefined, currency: string | null) => formatMoney(val, currency);

/**
 * Large statement figures in the currency they were reported in: crore and lakh
 * crore for rupees, M, B and T for the rest. No symbol when the currency isn't known.
 */
export const fmtBig = (val: number | null | undefined, currency: string | null = 'USD') => {
  if (val === null || val === undefined) return UNAVAILABLE;
  const abs = Math.abs(val);
  const sign = `${val < 0 ? '−' : ''}${currency ? formatMoney(0, currency, 0).replace('0', '') : ''}`;
  if (currency === 'INR') {
    if (abs >= 1e12) return `${sign}${formatNumber(abs / 1e12, 2, currency)} L Cr`;
    if (abs >= 1e7) return `${sign}${formatNumber(abs / 1e7, 0, currency)} Cr`;
    return `${sign}${formatNumber(abs, 0, currency)}`;
  }
  if (abs >= 1e12) return `${sign}${formatNumber(abs / 1e12, 2, 'USD')}T`;
  if (abs >= 1e9) return `${sign}${formatNumber(abs / 1e9, 2, 'USD')}B`;
  if (abs >= 1e6) return `${sign}${formatNumber(abs / 1e6, 1, 'USD')}M`;
  return `${sign}${formatNumber(abs, 0, 'USD')}`;
};

export const stanceColor = (stance: string | null | undefined) =>
  stance === 'bullish' ? 'var(--green)' : stance === 'bearish' ? 'var(--red)' : 'var(--fg-2)';

/** The phases of a trend in everyday words. */
export const PHASE_WORDS: Record<string, string> = {
  markup: 'Uptrend', markdown: 'Downtrend', accumulation: 'Basing', distribution: 'Topping', transition: 'No clear trend',
};

export const phaseColor = (phase: string | null | undefined) =>
  phase === 'markup' ? 'var(--green)'
  : phase === 'markdown' ? 'var(--red)'
  : phase === 'accumulation' ? 'var(--fg-2)'
  : phase === 'distribution' ? 'var(--fg-2)'
  : 'var(--fg-2)';
