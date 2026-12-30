'use client';

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { ButtonLink } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/States';
import { LinkTabs } from '@/components/ui/Tabs';
import { usePortfolio } from '@/context/PortfolioContext';
import { usePortfolioSelection } from './selection';

const FROM_LEDGER = 'Activity, risk and the journal come from your paper ledger. Real accounts show the holdings your broker lists right now.';

/** `paperOnly`: why a real account doesn't have the tab. */
const TABS: { href: string; label: string; paperOnly?: string }[] = [
  { href: '/portfolio', label: 'Holdings' },
  { href: '/portfolio/performance', label: 'Performance',
    paperOnly: 'Polaris reads your broker live and keeps nothing, so there’s no history to chart.' },
  { href: '/portfolio/allocation', label: 'Allocation' },
  { href: '/portfolio/activity', label: 'Activity', paperOnly: FROM_LEDGER },
  { href: '/portfolio/risk', label: 'Risk', paperOnly: FROM_LEDGER },
  { href: '/portfolio/journal', label: 'Journal', paperOnly: FROM_LEDGER },
];

/** Tabs that keep the selected book (`?p`). Real books only have tabs that read real data. */
export function PortfolioTabs() {
  const { selection, withSelection } = usePortfolioSelection();
  const real = selection.mode === 'real';
  return (
    <LinkTabs label="Portfolio sections"
              tabs={TABS.filter((t) => !real || !t.paperOnly).map((t) => ({ href: withSelection(t.href), label: t.label }))} />
  );
}

/** A paper-only tab opened with a real book selected says so, instead of showing paper data under a real label. */
export function PaperOnlyGuard({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { accounts } = usePortfolio();
  const { selection } = usePortfolioSelection();
  const paperOnly = TABS.find((t) => t.href === pathname)?.paperOnly;
  if (!paperOnly || selection.mode !== 'real') return <>{children}</>;
  const paper = accounts.find((a) => a.kind === 'paper');
  return (
    <EmptyState title="This tab covers paper portfolios"
                action={paper && <ButtonLink href={`${pathname}?p=${paper.id}`} variant="secondary">Switch to {paper.name}</ButtonLink>}>
      {paperOnly}
    </EmptyState>
  );
}
