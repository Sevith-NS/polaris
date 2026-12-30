import Link from 'next/link';
import { ButtonLink } from '@/components/ui/Button';
import { NavFund, NavInstitutions, NavLearn } from '@/components/ui/icons';
import { canUnlock } from '@/lib/access';
import { OPEN } from '@/lib/learn/lessons';
import { lessonsFor, type Standing } from '@/lib/sneak-peek';
import { Joined } from './Joined';
import { JoinWaitlist } from './JoinWaitlist';

const OPENS = [
  { icon: NavInstitutions, words: 'All of Institutions' },
  { icon: NavFund, words: 'All of Your fund' },
  { icon: NavLearn, words: `${OPEN.length - lessonsFor(false).length} more lessons in Learn` },
];

/** What's still closed, and the button to join the waitlist for it. `next` is the page the owner comes back to. */
export function Waitlist({ standing, next }: { standing: Standing; next: string }) {
  const why = <p className="mb-5 text-body-sm text-fg-2">None of this is open yet. Join the waitlist, and you’ll be among the first to get in.</p>;
  return (
    <section aria-labelledby="waitlist" className="glass rounded-2xl p-6">
      <h2 id="waitlist" className="text-body font-medium">One waitlist for all of it</h2>
      <ul className="mt-3 flex flex-col gap-2.5 text-body-sm text-fg-2">
        {OPENS.map(({ icon: Icon, words }) => <li key={words} className="flex items-center gap-3"><Icon size={18} className="shrink-0 text-fg-3" />{words}</li>)}
      </ul>
      <div className="mt-6 border-t border-white/10 pt-5">
        {standing === 'joined' && <Joined />}
        {standing === 'join' && <JoinWaitlist>{why}</JoinWaitlist>}
        {standing === 'signed-out' && <>{why}<ButtonLink href="/request-access" className="w-full">Join the waitlist</ButtonLink></>}
        {canUnlock() && <Link href={`/unlock?next=${encodeURIComponent(next)}`} className="mt-3 inline-flex min-h-11 items-center text-body-sm text-fg-2 underline underline-offset-4 hover:text-fg">Unlock with your key</Link>}
      </div>
    </section>
  );
}
