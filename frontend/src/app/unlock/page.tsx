import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Wordmark } from '@/components/shell/Wordmark';
import { Button, ButtonLink } from '@/components/ui/Button';
import { canUnlock, passEnds } from '@/lib/access';
import { formatDay } from '@/lib/format';
import { safeNext } from '@/lib/owner';
import { lock } from './unlock';
import { UnlockForm } from './UnlockForm';

export const generateMetadata = (): Metadata => (canUnlock() ? { title: 'Unlock', robots: { index: false } } : { title: 'Page not found' });

type Props = { searchParams: Promise<{ next?: string | string[] }> };

/** The owner's way in. The page is only there on a computer that has the owner's key and the paid part (docs/ARCHITECTURE.md §5.5). */
export default async function UnlockPage({ searchParams }: Props) {
  const { next: asked } = await searchParams; // first, so the page is made for each visit and not once in the build, where there's no key
  if (!canUnlock()) notFound();
  const next = safeNext(typeof asked === 'string' ? asked : null);
  const ends = await passEnds();
  return (
    <div className="ambient flex min-h-[100dvh] flex-col items-center gap-8 px-4 py-10">
      <header><Link href="/" aria-label="Polaris home"><Wordmark /></Link></header>
      <main className="glass w-full max-w-sm rounded-2xl p-6">
        <h1 className="text-h3 font-normal tracking-[-0.02em]">{ends ? 'You’re in' : 'Unlock with your key'}</h1>
        {ends ? (
          <>
            <p className="mt-2 text-body-sm text-fg-2">Everything is open in this browser until {formatDay(ends.toISOString())}.</p>
            <ButtonLink href="/institutions" className="mt-6 w-full">Open Institutions</ButtonLink>
            <form action={lock}><Button type="submit" variant="ghost" className="mt-2 w-full">Lock it again</Button></form>
          </>
        ) : (
          <>
            <p className="mt-2 text-body-sm text-fg-2">Only the owner of Polaris has a key. It opens Institutions, Your fund, and every lesson in this browser for 30 days.</p>
            <UnlockForm next={next} />
          </>
        )}
      </main>
    </div>
  );
}
