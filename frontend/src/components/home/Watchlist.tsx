'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { Panel } from '@/components/PageHeader';
import { Button } from '@/components/ui/Button';
import { Change } from '@/components/ui/Change';
import { EmptyState, ErrorState, LoadingBlock } from '@/components/ui/States';
import { useToast } from '@/components/ui/Toast';
import { PriceCell } from '@/components/watchlists/PriceCell';
import { QuotesNote } from '@/components/watchlists/QuotesNote';
import { ADD_BOX_ID, RemoveButton } from '@/components/watchlists/RemoveButton';
import { SYMBOL, SymbolSearch } from '@/components/watchlists/SymbolSearch';
import { errorMessage } from '@/lib/api';
import { useApi } from '@/lib/useApi';
import { useQuotes } from '@/lib/useQuotes';
import { addToWatchlist, removeFromWatchlist } from '@/lib/watchlist';
import type { Watchlist as WL } from '@/types/api';

/** The user's first watchlist, with live quotes. Created on first add. Adds from
 *  anywhere (this box, the search palette) land here through the shared cache. */
export function Watchlist() {
  const lists = useApi<{ watchlists: WL[] }>('/api/watchlists');
  const { data, error, loading, reload } = lists;
  const toast = useToast();
  const list = data?.watchlists[0];
  const prices = useQuotes(list?.symbols ?? []);
  const { quotes } = prices;

  // The row goes at once; the server confirms behind it (and it comes back on failure).
  const remove = async (symbol: string) => {
    if (!list) return;
    try {
      await removeFromWatchlist(symbol, [list.id]);
      toast.show({
        message: `Removed ${symbol}`,
        action: { label: 'Undo', onClick: () => { addToWatchlist(symbol, list.id).catch((err) => toast.show({ message: errorMessage(err), tone: 'error' })); } },
      });
    } catch (err) {
      toast.show({ message: errorMessage(err), tone: 'error' });
    }
  };

  return (
    <Panel level={2} id="watchlist-h" title="Watchlist" bodyClassName="flex flex-col gap-3"
           aside={list ? `${list.symbols.length} of 100` : undefined}>

      <AddSymbol listId={list?.id} have={list?.symbols ?? []} />

      {loading && !data ? <LoadingBlock lines={5} label="Loading watchlist" />
        : error && !data ? <ErrorState error={error} title="Couldn't load your watchlist" onRetry={reload} />
        : !list?.symbols.length ? (
          <EmptyState title="Your watchlist is empty">
            Add the symbols you follow. Prices refresh every minute while this page is open.
          </EmptyState>
        ) : (
          <>
          <QuotesNote prices={prices} list={lists} />
          <div className="overflow-x-auto">
            <table className="w-full text-table">
              <caption className="sr-only">Watchlist with last price and change today</caption>
              <thead>
                <tr className="border-b border-white/10 text-left text-caption text-fg-3">
                  <th scope="col" className="py-2 font-normal">Symbol</th>
                  <th scope="col" className="py-2 text-right font-normal">Last</th>
                  <th scope="col" className="py-2 text-right font-normal">Today</th>
                  <th scope="col" className="w-11 py-2"><span className="sr-only">Remove</span></th>
                </tr>
              </thead>
              <tbody>
                {list.symbols.map((s) => {
                  const q = quotes[s];
                  return (
                    <tr key={s} className="border-b border-white/[0.07] last:border-0">
                      <th scope="row" className="w-full max-w-0 py-2 pr-2 text-left font-normal">
                        <Link href={`/s/${encodeURIComponent(s)}`} className="flex min-h-9 flex-col justify-center hover:underline">
                          <span className="ticker truncate">{s}</span>
                          {q?.shortName && q.shortName !== s && <span className="truncate text-caption text-fg-3">{q.shortName}</span>}
                        </Link>
                      </th>
                      <td className="whitespace-nowrap py-2 text-right tabular">
                        <PriceCell q={q} failed={Boolean(prices.error)} />
                      </td>
                      <td className="whitespace-nowrap py-2 pl-2 text-right">{q?.regularMarketPrice != null ? <Change pct={q.regularMarketChangePercent} /> : null}</td>
                      <td className="py-2 text-right">
                        <RemoveButton symbol={s} onRemove={remove} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          </>
        )}
    </Panel>
  );
}

/** The add box: search and pick, or type an exact ticker and select Add. */
export function AddSymbol({ listId, have }: { listId?: string; have: string[] }) {
  const toast = useToast();
  const [input, setInput] = useState('');
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  const add = async (symbol: string) => {
    if (have.includes(symbol)) {
      setFormError(`${symbol} is already on your watchlist.`);
      return;
    }
    setBusy(true);
    setFormError('');
    try {
      await addToWatchlist(symbol, listId);
      setInput('');
      toast.show({ message: `Added ${symbol} to your watchlist` });
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const symbol = input.trim().toUpperCase();
    if (!SYMBOL.test(symbol)) {
      setFormError('Pick a result, or type a ticker like AAPL, RELIANCE.NS or BTC-USD.');
      return;
    }
    void add(symbol);
  };

  return (
    <div className="relative">
      <form onSubmit={submit} className="flex gap-2" noValidate>
        <label htmlFor={ADD_BOX_ID} className="sr-only">Search for a symbol to add</label>
        <SymbolSearch id={ADD_BOX_ID} value={input} onChange={(text) => { setInput(text); setFormError(''); }} onPick={(symbol) => void add(symbol)}
                      have={have} pickLabel="Add" invalid={Boolean(formError)} describedBy={formError ? 'wl-add-error' : undefined}
                      noMatches={(typed) => <>No matches. Select Add to use <span className="ticker">{typed}</span> as typed.</>} />
        <Button type="submit" variant="secondary" loading={busy}>Add</Button>
      </form>
      {formError && <p id="wl-add-error" role="alert" className="mt-2 text-caption text-down">{formError}</p>}
    </div>
  );
}
