import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = { title: 'Global flows' };

export default function GlobalFlowsLayout({ children }: { children: ReactNode }) {
  return children;
}
