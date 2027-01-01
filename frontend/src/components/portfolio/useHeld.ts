'use client';

import { usePortfolio } from '@/context/PortfolioContext';
import { heldPaper, heldReal } from '@/lib/homeSky';
import { useRealHoldings } from './useRealHoldings';

/**
 * What somebody owns in all their accounts, largest first. Real holdings come
 * first, then paper positions. Someone with a broker never gets paper ones
 * instead when it can't be read.
 */
export function useHeld() {
  const { accounts, book, loading, error } = usePortfolio();
  const brokers = accounts.filter((a) => a.kind === 'real');
  const { reads, loading: reading, reload } = useRealHoldings(brokers);
  const owned = heldReal(reads.flatMap((r) => r.data?.holdings ?? []));
  const paper = brokers.length ? [] : heldPaper(book?.positions ?? []);
  // Nobody has said yet what this person owns, or they couldn't.
  const unknown = !accounts.length || (!brokers.length && !book);
  const failed = unknown && error !== null;
  return {
    kind: owned.length ? 'real' as const : paper.length ? 'paper' as const : 'none' as const,
    held: owned.length ? owned : paper,
    waiting: reading || (unknown && !failed && loading),
    failed,
    reads, reload,
  };
}
