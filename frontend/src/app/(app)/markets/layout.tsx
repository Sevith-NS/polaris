import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import MarketsTabs from '@/components/MarketsTabs';

// The template again: a layout with a title of its own hides the root's from the views below it.
export const metadata: Metadata = { title: { default: 'Markets', template: '%s · Polaris' } };

export default function MarketsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-silver text-h2 font-normal tracking-[-0.03em] md:text-[40px] md:leading-[44px]">Markets</h1>
        <p className="text-body-sm text-fg-2">Things to look into, not advice. Prices are delayed, and all trading here is paper.</p>
      </div>
      <MarketsTabs />
      {children}
    </div>
  );
}
