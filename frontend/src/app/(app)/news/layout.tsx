import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = { title: 'News' };

export default function NewsLayout({ children }: { children: ReactNode }) {
  return children;
}
