'use client';

import dynamic from 'next/dynamic';
import type { ComponentProps, ComponentType } from 'react';
import type Backtest from '@/components/backtest/BacktestSection';
import type Desk from '@/components/agents/TradingDeskSection';
import type Fundamentals from '@/components/intel/DeepAnalysisSection';
import { Button } from '@/components/ui/Button';
import { EmptyState, LoadingBlock } from '@/components/ui/States';

/** The code didn't arrive: no network, or a new version replaced the file. Either way a reload gets it. */
export function TabFailed() {
  return (
    <div role="alert">
      <EmptyState title="This section didn’t load"
                  action={<Button variant="secondary" size="sm" onClick={() => window.location.reload()}>Reload the page</Button>}>
        Check your connection, then reload the page. The other sections still work.
      </EmptyState>
    </div>
  );
}

/** One tab shows at a time, so the code of the heavy ones comes when they are opened. */
const lazyTab = <P extends object>(load: () => Promise<{ default: ComponentType<P> }>, label: string) =>
  dynamic<P>(() => load().then((m) => m.default).catch((): ComponentType<P> => TabFailed),
    { ssr: false, loading: () => <LoadingBlock lines={8} label={label} /> });

export const DeskTab = lazyTab<ComponentProps<typeof Desk>>(() => import('@/components/agents/TradingDeskSection'), 'Loading the AI desk');
export const BacktestTab = lazyTab<ComponentProps<typeof Backtest>>(() => import('@/components/backtest/BacktestSection'), 'Loading the backtest');
export const FundamentalsTab = lazyTab<ComponentProps<typeof Fundamentals>>(() => import('@/components/intel/DeepAnalysisSection'), 'Loading fundamentals');
