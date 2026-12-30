import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = { title: 'Movers' };

export default function MoversLayout({ children }: { children: ReactNode }) {
  return children;
}
