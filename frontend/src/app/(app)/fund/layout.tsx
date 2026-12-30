import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = { title: { default: 'Your fund', template: '%s · Polaris' } };

export default function FundLayout({ children }: { children: ReactNode }) {
  return <div className="relative"><div aria-hidden="true" className="sky-night" />{children}</div>;
}
