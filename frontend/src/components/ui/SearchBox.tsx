'use client';

import clsx from 'clsx';
import { useId, useState, type KeyboardEvent, type ReactNode } from 'react';
import { inputClass } from './Field';

/** Something to pick. `taken` can't be picked again. */
export type SearchOption = { id: string; /** Shown in place of the id, for something without a ticker. */ title?: string; name?: string | null; meta?: string; taken?: boolean };

/**
 * A box that lists matches as you type (WAI-ARIA combobox). Arrow keys move
 * through them and Enter picks the highlighted one. With nothing highlighted
 * Enter submits the form around it. It needs a positioned parent, which sets how
 * wide the list is. Whoever uses it finds the matches.
 */
export function SearchBox({ id, value, onChange, onPick, open, onOpen, options, note, pickLabel, placeholder, label, invalid, describedBy }: {
  id: string; value: string; onChange: (text: string) => void; onPick: (id: string) => void;
  /** Whether the list shows, once something is typed. */
  open: boolean; onOpen: (open: boolean) => void;
  options: SearchOption[];
  /** Above the matches, or in their place: what is happening, or that there are none. */
  note?: ReactNode;
  pickLabel: string; placeholder: string;
  /** For a box without a label of its own on the page. */
  label?: string;
  invalid?: boolean; describedBy?: string;
}) {
  const listboxId = useId();
  const [active, setActive] = useState(-1);
  const showList = open && value.trim().length > 0;

  const pick = (option: string) => { onOpen(false); setActive(-1); onPick(option); };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' && options.length) { e.preventDefault(); onOpen(true); setActive((a) => Math.min(a + 1, options.length - 1)); }
    if (e.key === 'ArrowUp' && options.length) { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    if (e.key === 'Enter' && showList && options[active]) { e.preventDefault(); pick(options[active].id); }
    if (e.key === 'Escape' && showList) { e.preventDefault(); onOpen(false); setActive(-1); }
  };

  return (
    <>
      <input id={id} role="combobox" aria-label={label} aria-expanded={showList && options.length > 0} aria-controls={listboxId}
             aria-autocomplete="list" aria-activedescendant={showList && active >= 0 ? `${listboxId}-${active}` : undefined}
             value={value} placeholder={placeholder}
             onChange={(e) => { onChange(e.target.value); onOpen(true); setActive(-1); }}
             onFocus={() => onOpen(true)} onBlur={() => onOpen(false)} onKeyDown={onKeyDown}
             maxLength={64} autoComplete="off" spellCheck={false} aria-invalid={invalid}
             aria-describedby={describedBy} className={inputClass} />
      {showList && (
        <div className="glass-2 shadow-overlay absolute inset-x-0 top-full bg-ink-2 z-30 mt-1 max-h-80 overflow-y-auto overflow-x-hidden rounded-xl py-1">
          {note}
          <ul id={listboxId} role="listbox" aria-label="Search results">
            {options.map((o, i) => (
              <li key={o.id} id={`${listboxId}-${i}`} role="option" aria-selected={i === active} aria-disabled={o.taken}
                  onMouseEnter={() => setActive(i)}
                  // mousedown, not click: it runs before the input's blur closes the list.
                  onMouseDown={(e) => { e.preventDefault(); if (!o.taken) pick(o.id); }}
                  className={clsx('flex min-h-11 items-center justify-between gap-3 px-3 py-1.5',
                    o.taken ? 'cursor-default' : 'cursor-pointer', i === active && 'bg-white/[0.06]')}>
                <span className="flex min-w-0 flex-col">
                  <span className="flex min-w-0 items-baseline gap-2">
                    {o.title ? <span className="truncate text-body-sm text-fg">{o.title}</span> : <span className="ticker shrink-0 text-body-sm">{o.id}</span>}
                    {o.name && <span className="truncate text-body-sm text-fg-2">{o.name}</span>}
                  </span>
                  {o.meta && <span className="truncate text-caption text-fg-3">{o.meta}</span>}
                </span>
                <span className={clsx('shrink-0 text-caption', o.taken ? 'text-fg-3' : 'text-fg')}>{o.taken ? 'In list' : pickLabel}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
