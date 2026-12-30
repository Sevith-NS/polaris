import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = { title: 'FII and DII' };

export default function FiiDiiLayout({ children }: { children: ReactNode }) {
  return children;
}
