'use client';

import clsx from 'clsx';
import type { MouseEvent } from 'react';
import { X } from '@/components/ui/icons';

/** The add box (AddSymbol), where focus goes once no row is left. */
export const ADD_BOX_ID = 'wl-add';

/**
 * Takes a symbol off a watchlist. Its row goes away with the focus in it, so
 * focus moves first: to the next row's button, else the previous one's, else the add box.
 */
export function RemoveButton({ symbol, onRemove, className }: { symbol: string; onRemove: (symbol: string) => void; className?: string }) {
  const remove = (e: MouseEvent<HTMLButtonElement>) => {
    const row = e.currentTarget.closest('tr');
    const next = (row?.nextElementSibling ?? row?.previousElementSibling)?.querySelector<HTMLElement>('[data-remove]');
    (next ?? document.getElementById(ADD_BOX_ID))?.focus();
    onRemove(symbol);
  };
  return (
    <button type="button" data-remove onClick={remove} aria-label={`Remove ${symbol}`}
            // A held Enter would carry on into the next row.
            onKeyDown={(e) => { if (e.repeat) e.preventDefault(); }}
            className={clsx('grid min-h-11 min-w-11 place-items-center text-fg-3 hover:text-fg focus-visible:outline-offset-[-2px]', className)}>
      <X size={14} />
    </button>
  );
}
