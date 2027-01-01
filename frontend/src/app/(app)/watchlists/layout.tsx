import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = { title: 'Watchlists' };

export default function WatchlistsLayout({ children }: { children: ReactNode }) {
  return children;
}
