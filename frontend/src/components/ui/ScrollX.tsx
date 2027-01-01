'use client';

import clsx from 'clsx';
import { useEffect, useRef, useState, type ReactNode } from 'react';

/**
 * A wide table that scrolls sideways where it doesn't fit. A table without links
 * gives the keyboard nothing to stop on, so while there is something to scroll
 * the box itself takes focus, and the arrow keys move it.
 */
export function ScrollX({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [scrolls, setScrolls] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const watcher = new ResizeObserver(() => setScrolls(el.scrollWidth > el.clientWidth + 1));
    watcher.observe(el);
    for (const child of el.children) watcher.observe(child);
    return () => watcher.disconnect();
  }, []);

  return (
    <div ref={box} className={clsx('relative overflow-x-auto focus-visible:-outline-offset-2', className)}
         {...(scrolls && { tabIndex: 0, role: 'region', 'aria-label': label })}>
      {children}
    </div>
  );
}
