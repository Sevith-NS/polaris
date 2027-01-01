'use client';

import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { errorMessage } from '@/lib/api';
import { addToWatchlist } from '@/lib/watchlist';
import { ADD_BOX_ID } from './RemoveButton';
import { SYMBOL, SymbolSearch } from './SymbolSearch';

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
