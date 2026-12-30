'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { BailoutToCSRError } from 'next/dist/shared/lib/lazy-dynamic/bailout-to-csr';
import { useEffect, useState } from 'react';
import { usePortfolio } from '@/context/PortfolioContext';
import { defaultUniverse } from '@/lib/markets';
import type { UniverseMeta } from '@/types/discover';

/** Shown until the first scan returns the real list (live counts, groups, availability). */
export const FALLBACK_UNIVERSES: UniverseMeta[] = [
  { id: 'us_large', label: 'US Large Cap', group: 'US', count: 0, available: true },
  { id: 'nifty50', label: 'NIFTY 50', group: 'India', count: 0, available: true },
  { id: 'bonds', label: 'Bond ETFs', group: 'Bonds', count: 0, available: true },
  { id: 'crypto', label: 'Crypto Majors', group: 'Crypto', count: 0, available: true },
];

/**
 * The list to open on when the address names none: the one that fits the
 * markets this person chose. The layout nearly always sends their profile with
 * the page. When it couldn't, the view stays on its Suspense fallback until
 * PortfolioProvider has asked again, so it never shows one list and then
 * another, and never asks the API for both. Without a profile it's NIFTY 50, as on Home.
 */
function useDefaultUniverse(skip: boolean): string {
  const { profile, profileError } = usePortfolio();
  if (!skip && !profile && !profileError) {
    // The server won't learn more while it renders this page, so the browser takes over from here.
    if (typeof window === 'undefined') throw new BailoutToCSRError('The markets this person chose');
    // A context can't wake a view that hasn't mounted yet, so it looks again every 100 ms.
    throw new Promise((resolve) => { setTimeout(resolve, 100); });
  }
  return defaultUniverse(profile?.markets ?? []);
}

/**
 * The universe every Markets view scans, kept in `?u=` so Overview, Ideas,
 * Levels and Screens all show the same market as you move between them.
 */
export function useUniverse(): [string, (id: string) => void] {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const named = params.get('u');
  const first = useDefaultUniverse(Boolean(named));
  const set = (id: string) => {
    const next = new URLSearchParams(params);
    next.set('u', id);
    router.replace(`${pathname}?${next}`, { scroll: false });
  };
  return [named || first, set];
}

/** "50 stocks", or "20 symbols" for a list that also has funds, coins or indices. */
export function countOf(n: number, lists: UniverseMeta[], id: string): string {
  const shares = ['US', 'India'].includes(lists.find((l) => l.id === id)?.group ?? '');
  return `${n} ${shares ? 'stock' : 'symbol'}${n === 1 ? '' : 's'}`;
}

const memory = { list: FALLBACK_UNIVERSES };

/**
 * The picker's list: the newest one any response carried, remembered across
 * Markets views so one opened from another tab starts with the full list.
 */
export function useUniverses(fresh: UniverseMeta[] | undefined): UniverseMeta[] {
  const [list, setList] = useState(memory.list);
  if (fresh?.length && fresh !== list) setList(fresh);
  useEffect(() => { memory.list = list; }, [list]);
  return list;
}
