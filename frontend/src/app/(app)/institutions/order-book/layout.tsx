import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = { title: 'Order book' };

export default function OrderBookLayout({ children }: { children: ReactNode }) {
  return children;
}
