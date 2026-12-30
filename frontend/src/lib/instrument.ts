'use client';

import type { Quote } from '@/types/api';
import { HUNDREDTHS, formatDateTime } from './format';
import { useApi } from './useApi';

export type AssetClass = 'Equity' | 'Crypto' | 'Currency' | 'Future' | 'Index';

const SUFFIX_EXCHANGE: Record<string, string> = {
  NS: 'NSE', BO: 'BSE', L: 'LSE', T: 'Tokyo', HK: 'HKEX', SI: 'SGX', TO: 'TSX', AX: 'ASX',
  DE: 'Xetra', PA: 'Euronext Paris', AS: 'Euronext Amsterdam', SW: 'SIX', MI: 'Borsa Italiana',
};

/** What a symbol is, from Yahoo symbology. Data is delayed unless it's crypto. */
export function describe(symbol: string): { assetClass: AssetClass; exchange: string | null; delay: string } {
  const s = symbol.toUpperCase();
  if (/-(USD|USDT|INR|EUR|GBP)$/.test(s)) return { assetClass: 'Crypto', exchange: null, delay: 'Near real-time' };
  if (s.endsWith('=X')) return { assetClass: 'Currency', exchange: 'FX', delay: 'Delayed' };
  if (s.endsWith('=F')) return { assetClass: 'Future', exchange: null, delay: '15m delayed' };
  if (s.startsWith('^')) return { assetClass: 'Index', exchange: null, delay: '15m delayed' };
  const suffix = s.includes('.') ? s.split('.').pop()! : '';
  return { assetClass: 'Equity', exchange: SUFFIX_EXCHANGE[suffix] ?? (suffix ? null : 'US'), delay: '15m delayed' };
}

/** Quotes in minor units (pence, cents) converted to the major currency. `currency` is null when the quote names none. */
export function normalizeQuote(q: Quote | undefined | null): { price: number | null; currency: string | null } {
  const raw = q?.regularMarketPrice;
  const ccy = q?.currency ?? null;
  if (ccy === null || typeof raw !== 'number' || !Number.isFinite(raw)) {
    return { price: typeof raw === 'number' && Number.isFinite(raw) ? raw : null, currency: ccy?.toUpperCase() ?? null };
  }
  return HUNDREDTHS[ccy] ? { price: raw / 100, currency: HUNDREDTHS[ccy] } : { price: raw, currency: ccy.toUpperCase() };
}

const priceOf = (q: Quote | undefined) => (q?.regularMarketPrice ? q.regularMarketPrice : null);

/** Units of `to` per one unit of `from`, from a live FX quote. 1 when equal, null while loading or when `failed`. */
export function useFxRate(from: string | null, to: string | null): { rate: number | null; failed: boolean; reload: () => void } {
  const path = (a: string, b: string) => `/api/quote?symbol=${a}${b}=X`;
  const direct = useApi<Quote>(from && to && from !== to ? path(from, to) : null);
  // Yahoo gives four decimals, too few for a small rate such as INR to USD, so that one is read the other way round, as the API does.
  const small = (priceOf(direct.data) ?? 1) < 0.1;
  const inverse = useApi<Quote>(from && to && small ? path(to, from) : null);
  const used = small ? inverse : direct;
  const found = priceOf(used.data);
  const rate = from && from === to ? 1 : found && small ? 1 / found : found;
  return { rate, failed: rate === null && !used.loading && Boolean(from && to), reload: used.reload };
}

/** When a price last traded, for a note beside one that is old. Null when the source didn't say. */
export function priceTime(q: Quote): string | null {
  return q.regularMarketTime ? formatDateTime(new Date(q.regularMarketTime * 1000).toISOString()) : null;
}
