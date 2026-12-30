import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = { title: 'Levels' };

export default function LevelsLayout({ children }: { children: ReactNode }) {
  return children;
}
