import { ErrorState, StaleNote } from '@/components/ui/States';
import type { ApiState } from '@/lib/useApi';

/** What a failed refresh means for one table: said once, about its prices first, then about the list itself. */
export function QuotesNote({ prices, list }: { prices: ApiState<unknown>; list?: ApiState<unknown> }) {
  if (prices.error && !prices.data) return <ErrorState error={prices.error} title="Couldn't load the prices" onRetry={prices.reload} />;
  return <StaleNote state={prices.error || !list ? prices : list} />;
}
