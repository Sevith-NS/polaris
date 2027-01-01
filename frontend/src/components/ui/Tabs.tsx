'use client';

import clsx from 'clsx';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useLayoutEffect, useRef, type KeyboardEvent } from 'react';

// The focus ring is drawn inside the tab, because the row scrolls and would cut it off outside.
const tabClass = (active: boolean) => clsx(
  'relative flex min-h-11 shrink-0 items-center px-1.5 text-body-sm transition-colors duration-fast focus-visible:-outline-offset-2',
  active
    ? 'text-fg before:absolute before:inset-x-1 before:bottom-0 before:h-0.5 before:bg-fg group-data-[measured]/row:before:hidden'
    : 'text-fg-2 hover:text-fg',
);

// The row reaches 4px past the frame on both sides, so the first label lines up with the text above it.
const frameClass = 'min-w-0 border-b border-line';
const rowClass = 'group/row relative -mx-1 -mb-px flex gap-4 overflow-x-auto [scrollbar-width:none]';

/** The room a tab has on each side of its underline: `inset-x-1` above. */
const INSET = 4;

/**
 * Keeps the chosen tab in view inside its row, and slides one underline to it.
 * Until this has run, the chosen tab draws its own underline (tabClass).
 */
function useTabRow(chosen: string | undefined, labels: string) {
  const row = useRef<HTMLDivElement>(null);
  const opened = useRef(false);

  useLayoutEffect(() => {
    const el = row.current;
    const tab = el?.querySelector<HTMLElement>('[aria-current="page"], [aria-selected="true"]');
    if (!el || !tab) return;
    // Scrolls the row only. scrollIntoView would move the page as well.
    const still = !opened.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollTo({ left: tab.offsetLeft - (el.clientWidth - tab.offsetWidth) / 2, behavior: still ? 'instant' : 'smooth' });
    opened.current = true;
  }, [chosen]);

  useLayoutEffect(() => {
    const el = row.current;
    const line = el?.querySelector<HTMLElement>('[data-line]');
    const tab = el?.querySelector<HTMLElement>('[aria-current="page"], [aria-selected="true"]');
    if (!el || !line || !tab) { el?.removeAttribute('data-measured'); return; }
    const place = () => {
      line.style.transform = `translateX(${tab.offsetLeft + INSET}px) scaleX(${tab.offsetWidth - 2 * INSET})`;
      el.dataset.measured = '';
    };
    place();
    const watcher = new ResizeObserver(place); // a label that grows, such as a count, moves the tabs after it
    for (const child of el.children) if (child !== line) watcher.observe(child);
    return () => watcher.disconnect();
  }, [chosen, labels]);

  return row;
}

const Line = () => (
  <span aria-hidden="true" data-line=""
        className="absolute bottom-0 left-0 hidden h-0.5 w-px origin-left bg-fg transition-transform duration-base ease-standard group-data-[measured]/row:block" />
);

/**
 * Tabs that are links: each tab has its own URL, so it can be shared and reloaded.
 * `exact`: the query is part of the address too, for tabs that share one path.
 */
export function LinkTabs({ tabs, label, exact = false }: {
  tabs: { href: string; label: string }[];
  label: string;
  exact?: boolean;
}) {
  const pathname = usePathname();
  const search = useSearchParams();
  const here = pathname + (search.toString() ? `?${search}` : '');
  const isActive = (href: string) => (exact || href.includes('?') ? here : pathname) === href;
  const row = useTabRow(tabs.find((t) => isActive(t.href))?.href, tabs.map((t) => t.label).join());
  return (
    <nav aria-label={label} className={frameClass}>
      <div ref={row} className={rowClass}>
        {tabs.map((t) => (
          <Link key={t.href} href={t.href} scroll={false} aria-current={isActive(t.href) ? 'page' : undefined}
                className={tabClass(isActive(t.href))}>
            {t.label}
          </Link>
        ))}
        <Line />
      </div>
    </nav>
  );
}

/** In-page tabs (WAI-ARIA tabs pattern, arrow-key navigation). */
export function Tabs<T extends string>({ tabs, value, onChange, label, idPrefix }: {
  tabs: { id: T; label: string }[];
  value: T;
  onChange: (id: T) => void;
  label: string;
  idPrefix: string;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const row = useTabRow(value, tabs.map((t) => t.label).join());
  const onKey = (e: KeyboardEvent, i: number) => {
    const delta = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!delta && e.key !== 'Home' && e.key !== 'End') return;
    e.preventDefault();
    const next = e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : (i + delta + tabs.length) % tabs.length;
    onChange(tabs[next].id);
    refs.current[next]?.focus();
  };
  return (
    <div className={frameClass}>
      <div ref={row} role="tablist" aria-label={label} className={rowClass}>
        {tabs.map((t, i) => (
          <button key={t.id} ref={(el) => { refs.current[i] = el; }} role="tab" type="button"
                  id={`${idPrefix}-tab-${t.id}`} aria-controls={`${idPrefix}-panel-${t.id}`}
                  aria-selected={value === t.id} tabIndex={value === t.id ? 0 : -1}
                  onClick={() => onChange(t.id)} onKeyDown={(e) => onKey(e, i)}
                  className={tabClass(value === t.id)}>
            {t.label}
          </button>
        ))}
        <Line />
      </div>
    </div>
  );
}
