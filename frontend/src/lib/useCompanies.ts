'use client';

import { useApi, useAskAgain } from './useApi';
import type { CompaniesResponse } from '@/types/api';

const DAY_MS = 24 * 60 * 60_000;

/** The name, sector and industry behind each symbol. They hardly ever change, so they're read once a day. */
export function useCompanies(symbols: string[]) {
  // In one order whatever the list's, so a list sorted by value isn't asked for again when two holdings swap places.
  const asked = [...symbols].sort().slice(0, 250); // the most the API takes
  const state = useApi<CompaniesResponse>(
    asked.length ? `/api/companies?symbols=${encodeURIComponent(asked.join(','))}` : null, { freshMs: DAY_MS });
  useAskAgain(Boolean(state.data?.missing.length), state.reload); // the names it had no time to look up
  return { ...state, companies: state.data?.companies ?? {} };
}
