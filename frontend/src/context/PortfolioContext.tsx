'use client';

/**
 * The signed-in user's paper account, read from the server ledger.
 *
 * v1 kept the portfolio in localStorage, so clearing the browser erased the
 * track record and nothing tied it to the user. Now the server is the record:
 * this context only caches what /api/accounts returns and re-reads it after
 * every order. Prices for orders are set by the server, never sent from here.
 */
import { useRouter } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { apiGet, apiPost } from '@/lib/api';
import { onBrokersChanged } from '@/lib/brokers';
import { exchangesOf } from '@/lib/sessions';
import { cached, refresh as load, useApi, useAskAgain } from '@/lib/useApi';
import type { Account, OrderResult, PositionsResponse, Profile } from '@/types/api';

/** Shape older components read (agents desk, assistant context). */
export type Position = { symbol: string; shares: number; averagePrice: number };

type PortfolioState = {
  loading: boolean;
  /** Why the accounts or the book couldn't be read. A `book` beside it is the last good one, from `updatedAt`. */
  error: unknown;
  updatedAt: number | null;
  profile: Profile | null;
  /** Why there is no profile. */
  profileError: unknown;
  /** Every account, paper and real. `account` is the paper one this context trades. */
  accounts: Account[];
  account: Account | null;
  book: PositionsResponse | null;
  /** Cash in the account currency. */
  balance: number;
  positions: Position[];
  refresh: () => Promise<void>;
  /** `orderId` makes a retry safe: the server fills each id once (lib/orders.ts). */
  placeOrder: (orderId: string, symbol: string, side: 'buy' | 'sell', quantity: string,
               extra?: { stop_price?: number; note?: string }) => Promise<OrderResult>;
};

const PortfolioContext = createContext<PortfolioState | null>(null);

/** How often the book is priced again while the tab is visible. */
const BOOK_MS = 2 * 60_000;
const ACCOUNTS = '/api/accounts';
const NO_ACCOUNTS: Account[] = [];
const bookPath = (account: Account) => `${ACCOUNTS}/${account.id}/positions`;
/** Real (broker) accounts are read-only; this context drives paper trading. */
const paperOf = (accounts: Account[]) => accounts.find((a) => a.kind === 'paper') ?? null;

export function PortfolioProvider({ children, initialProfile = null }: { children: ReactNode; initialProfile?: Profile | null }) {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(initialProfile);
  const [profileError, setProfileError] = useState<unknown>(null);
  // The signed-in layout already read /api/me on the server, unless that failed or took too long.
  const askedProfile = useRef(initialProfile !== null);

  const list = useApi<{ accounts: Account[] }>(ACCOUNTS);
  const accounts = list.data?.accounts ?? NO_ACCOUNTS;
  const account = paperOf(accounts);
  const path = account && bookPath(account);
  const held = path ? cached<PositionsResponse>(path)?.data?.positions ?? [] : [];
  const priced = useApi<PositionsResponse>(path, { refreshMs: BOOK_MS, markets: exchangesOf(held.map((p) => p.symbol)) });
  const book = priced.data ?? null;

  const loadProfile = useCallback(async () => {
    try {
      const me = await apiGet<Profile>('/api/me');
      setProfile(me);
      setProfileError(null);
      // The layout lets people in when it couldn't read the profile (outage, timeout).
      // This copy can tell: someone who hasn't finished onboarding goes there now.
      if (!me.onboarded) router.replace('/onboarding');
    } catch (err) {
      setProfileError(err);
    }
  }, [router]);

  useEffect(() => {
    if (askedProfile.current) return;
    askedProfile.current = true;
    void loadProfile();
  }, [loadProfile]);
  useAskAgain(Boolean(profileError), loadProfile); // once more, or a short outage would pick their market for the whole visit

  const refresh = useCallback(async () => {
    await Promise.all([loadProfile(), load(ACCOUNTS, true)]);
    const paper = paperOf(cached<{ accounts: Account[] }>(ACCOUNTS)?.data?.accounts ?? NO_ACCOUNTS);
    if (paper) await load(bookPath(paper), true);
  }, [loadProfile]);

  // Broker accounts appear and go when a broker login finishes in another tab.
  useEffect(() => onBrokersChanged(() => { void refresh(); }), [refresh]);

  const placeOrder = useCallback<PortfolioState['placeOrder']>(async (orderId, symbol, side, quantity, extra) => {
    if (!account) throw new Error('No paper account yet.');
    try {
      const result = await apiPost<OrderResult>(`/api/accounts/${account.id}/orders`, {
        symbol, side, quantity,
        client_order_id: orderId,
        ...(extra?.stop_price ? { stop_price: String(extra.stop_price) } : {}),
        ...(extra?.note ? { note: extra.note } : {}),
      });
      await load(bookPath(account), true);
      return result;
    } catch (err) {
      // Only the reply may have been lost, so the book is read again to show whether the order went in.
      void load(bookPath(account), true);
      throw err;
    }
  }, [account]);

  const loading = list.loading || priced.loading || (!profile && !profileError);
  const error = book ? priced.error : list.error ?? priced.error;
  const { updatedAt } = priced;
  const value = useMemo<PortfolioState>(() => ({
    loading, error, updatedAt, profile, profileError, accounts, account, book, refresh, placeOrder,
    balance: book ? Number(book.cash) : 0,
    positions: (book?.positions ?? []).map((p) => ({
      symbol: p.symbol, shares: Number(p.quantity), averagePrice: Number(p.avg_cost),
    })),
  }), [loading, error, updatedAt, profile, profileError, accounts, account, book, refresh, placeOrder]);

  return <PortfolioContext.Provider value={value}>{children}</PortfolioContext.Provider>;
}

export function usePortfolio() {
  const ctx = useContext(PortfolioContext);
  if (!ctx) throw new Error('usePortfolio must be used inside <PortfolioProvider>');
  return ctx;
}
