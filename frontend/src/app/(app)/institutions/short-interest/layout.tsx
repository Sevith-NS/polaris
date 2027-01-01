import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = { title: 'Short interest' };

export default function ShortInterestLayout({ children }: { children: ReactNode }) {
  return children;
}
