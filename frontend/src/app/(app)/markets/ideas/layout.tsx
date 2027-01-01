import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = { title: 'Ideas' };

export default function IdeasLayout({ children }: { children: ReactNode }) {
  return children;
}
