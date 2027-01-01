import type { Metadata } from 'next';
import { Suspense, type ReactNode } from 'react';
import { LinkTabs } from '@/components/ui/Tabs';

// The template again: a layout with a title of its own hides the root's from the views below it.
export const metadata: Metadata = { title: { default: 'Institutions', template: '%s · Polaris' } };

const VIEWS = [
  { href: '/institutions', label: 'Ownership' },
  { href: '/institutions/order-book', label: 'Order book' },
  { href: '/institutions/fii-dii', label: 'FII and DII' },
  { href: '/institutions/short-interest', label: 'Short interest' },
  { href: '/institutions/global-flows', label: 'Global flows' },
];

/** Every view of Institutions has its own address, on the same night sky (docs/DESIGN.md §9.8). */
export default function InstitutionsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex flex-col gap-8">
      <div aria-hidden="true" className="sky-night" />
      <Suspense fallback={<div className="h-11 border-b border-line" />}><LinkTabs label="Institutions views" tabs={VIEWS} /></Suspense>
      {children}
    </div>
  );
}
