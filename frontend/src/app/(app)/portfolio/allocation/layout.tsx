import type { Metadata } from 'next';
import type { ReactNode } from 'react';

// The whole title: the Portfolio layout above names none for its tabs to fill in.
export const metadata: Metadata = { title: { absolute: 'Allocation · Polaris' } };

export default function AllocationLayout({ children }: { children: ReactNode }) {
  return children;
}
