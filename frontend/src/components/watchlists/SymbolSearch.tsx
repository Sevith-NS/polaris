'use client';

import { useState, type ReactNode } from 'react';
import { SearchBox } from '@/components/ui/SearchBox';
import { toOption, useSymbolSearch } from '@/lib/useSymbolSearch';

/** What the API takes as a symbol (flint_api/validators.py), so mistakes show before sending. */
export const SYMBOL = /^[A-Za-z0-9^][A-Za-z0-9.\-=&^]{0,23}$/;

/** A box that searches symbols as you type. An exact ticker works as typed, because Enter submits the form around it. */
export function SymbolSearch({ value, have = [], noMatches, ...box }: {
  id: string; value: string; onChange: (text: string) => void; onPick: (symbol: string) => void;
  /** Symbols that can't be picked again. */
  have?: string[];
  pickLabel: string; noMatches: (typed: string) => ReactNode; invalid: boolean; describedBy?: string;
}) {
  const [open, setOpen] = useState(false);
  const query = value.trim();
  const { results, status, error } = useSymbolSearch(open ? query : '');
  const options = query ? results.slice(0, 8).map(toOption).map(({ symbol, ...o }) => ({ ...o, id: symbol, taken: have.includes(symbol) })) : [];
  return (
    <SearchBox {...box} value={value} open={open} onOpen={setOpen} options={options} placeholder="Search a name or ticker"
               note={status === 'error' ? <p role="alert" className="px-3 py-2 text-body-sm text-down">{error}</p>
                 : options.length ? null
                 : status === 'loading' ? <p role="status" className="px-3 py-2 text-body-sm text-fg-3">Searching</p>
                 : <p className="px-3 py-2 text-body-sm text-fg-2">{noMatches(query.toUpperCase())}</p>} />
  );
}
