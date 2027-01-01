import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = { title: 'Screens' };

export default function ScreensLayout({ children }: { children: ReactNode }) {
  return children;
}
