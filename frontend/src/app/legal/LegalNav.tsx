'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

/** The legal pages' header links, with the open one marked. */
export function LegalNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Legal" className="flex gap-4 text-body-sm text-fg-2">
      {[['Privacy', '/legal/privacy'], ['Terms', '/legal/terms']].map(([label, href]) => (
        <Link key={href} href={href} aria-current={pathname === href ? 'page' : undefined}
              className="inline-flex min-h-11 min-w-11 items-center justify-center underline-offset-8 hover:text-fg aria-[current=page]:text-fg aria-[current=page]:underline">
          {label}
        </Link>
      ))}
    </nav>
  );
}
