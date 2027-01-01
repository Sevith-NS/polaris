'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import type { LandingStars as Stars } from './LandingStars';

const Failed = () => <p className="text-body-sm text-fg-2">The stars didn’t load. Reload the page to see them.</p>;

// The stars' code loads with the section, so the hero never waits for it, and the page stays up when it can't load.
const LandingStars = dynamic<ComponentProps<typeof Stars>>(
  () => import('./LandingStars').then((m) => m.LandingStars).catch(() => Failed),
  { ssr: false, loading: () => <p role="status" className="text-caption text-fg-3">Getting the stars</p> },
);

/**
 * The landing's star map. The stars leave the horizon when the section comes into
 * view. Until then `children`, the same figures as text, and the tab stop keep the
 * section there for a screen reader and a keyboard.
 */
export function LandingSky({ className, children, ...stars }: ComponentProps<typeof Stars> & { className: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (!box.current) return;
    const watch = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setSeen(true);
      watch.disconnect();
    }, { rootMargin: '0px 0px -35% 0px' });
    watch.observe(box.current);
    return () => watch.disconnect();
  }, []);

  return (
    <div ref={box} role="group" aria-label="Large companies as stars" tabIndex={seen ? -1 : 0} onFocus={() => setSeen(true)}
         className={`landing-sky ${className}`}>
      {seen ? <LandingStars {...stars} /> : children}
    </div>
  );
}
