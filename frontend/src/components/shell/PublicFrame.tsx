import Link from 'next/link';
import type { ReactNode } from 'react';
import { LegalLinks } from '@/app/legal/LegalLinks';
import { buttonClass } from '@/components/ui/Button';
import { DISCLAIMER } from '@/lib/legal';
import { UserStorage } from './UserStorage';
import { Wordmark } from './Wordmark';

const column = 'mx-auto w-full max-w-[1176px] px-4 md:px-8';

/** The frame around a page that's open to everyone, for a visitor and for somebody who hasn't finished setting up. */
export function PublicFrame({ userId, children }: { userId: string | null; children: ReactNode }) {
  return (
    <UserStorage userId={userId}>
      <div className="ambient flex min-h-[100dvh] flex-col">
        <a href="#main" className="sr-only z-[70] rounded-sm bg-fg px-3 py-2 text-ink-0 focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
          Skip to content
        </a>
        <header className={`relative z-10 flex min-h-16 items-center justify-between gap-2 pt-[env(safe-area-inset-top,0px)] ${column}`}>
          <Link href="/" aria-label="Polaris home"><Wordmark /></Link>
          <nav aria-label="Account" className="flex items-center gap-1">
            {userId ? <Link href="/home" className={buttonClass('primary')}>Open Polaris</Link> : (
              <>
                <Link href="/sign-in" className={buttonClass('ghost', 'md', 'px-3 md:px-5')}>Sign in</Link>
                <Link href="/request-access" className={buttonClass('primary', 'md', 'px-4 md:px-5')}>Request access</Link>
              </>
            )}
          </nav>
        </header>
        <main id="main" tabIndex={-1} className={`flex-1 pb-16 pt-6 outline-none lg:pt-10 ${column}`}>{children}</main>
        <footer className={`flex flex-wrap items-center gap-x-6 gap-y-1 pb-6 text-caption text-fg-3 ${column}`}>
          <p>{DISCLAIMER}</p>
          <LegalLinks />
        </footer>
      </div>
    </UserStorage>
  );
}
