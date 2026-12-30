'use client';

import { useEffect } from 'react';
import { onBrokersChanged } from '@/lib/brokers';
import { isFirst, useApiAll } from '@/lib/useApi';
import type { Account, HoldingsResponse } from '@/types/api';

// Every read goes to the broker, live.
const REFRESH_MS = 3 * 60_000;
const FRESH_MS = 30_000;

/**
 * Live broker holdings for one or more real accounts. Each account loads on its
 * own, so one broker's trouble never hides another's holdings, and a failed
 * refresh keeps the last good ones.
 */
export function useRealHoldings(accounts: Account[]) {
  // A broker that needs a reconnect can't be read.
  const live = accounts.filter((a) => a.sync?.status === 'connected');
  const { states, reload } = useApiAll<HoldingsResponse>(
    live.map((a) => `/api/accounts/${a.id}/holdings`), { refreshMs: REFRESH_MS, freshMs: FRESH_MS });
  useEffect(() => onBrokersChanged(reload), [reload]);

  const unread = { data: undefined, error: null, loading: false, updatedAt: null };
  return {
    reads: accounts.map((account) => ({ account, ...(states[live.indexOf(account)] ?? unread) })),
    /** An account hasn't answered yet, so a total would still jump. */
    loading: states.some(isFirst),
    reload,
  };
}
