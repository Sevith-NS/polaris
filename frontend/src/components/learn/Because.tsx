'use client';

import Link from 'next/link';
import { useHeld } from '@/components/portfolio/useHeld';
import { ArrowRight } from '@/components/ui/icons';
import { useNow } from '@/lib/browser';
import { becauseOf } from '@/lib/learn/because';
import { lessonOf } from '@/lib/learn/lessons';
import { useCompanies } from '@/lib/useCompanies';

/** The lessons that fit what somebody holds, out of the ones they can play. Real holdings count, and paper ones only when there's no broker, as on Home. */
export function Because({ mine }: { mine: string[] }) {
  const { kind, held } = useHeld();
  const now = useNow();
  const rows = now ? becauseOf(held.map((h) => ({ symbol: h.symbol, name: h.code })), now).filter((r) => mine.includes(r.lesson)) : [];
  const { companies } = useCompanies(rows.map((r) => r.symbol));
  if (!rows.length) return null;

  return (
    <section aria-labelledby="because" className="glass mt-8 rounded-2xl p-5 md:p-7">
      <h2 id="because" className="text-h3 font-normal tracking-[-0.02em]">{kind === 'real' ? 'Because of what you own' : 'Because of your paper portfolio'}</h2>
      <ul className="mt-3 divide-y divide-white/[0.08]">
        {rows.map((r) => (
          <li key={r.lesson} className="flex flex-col gap-x-8 gap-y-1 py-2.5 max-md:py-4 md:flex-row md:items-center">
            <p className="w-40 shrink-0 text-body font-medium">{companies[r.symbol]?.name ?? r.name}</p>
            <p className="flex-1 text-body-sm text-fg-2">{r.said} {r.learn}</p>
            <Link href={`/learn/${r.lesson}`} className="flex min-h-11 shrink-0 items-center gap-2 self-start rounded-md text-body-sm underline-offset-4 hover:underline md:self-center">
              {lessonOf(r.lesson)?.title} <ArrowRight size={14} />
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-caption text-fg-3">
        {rows.some((r) => r.lesson === 'india-flows') && 'Foreign investors’ figure is from the Reserve Bank of India, Handbook of Statistics 2026. '}This is learning, not advice.
      </p>
    </section>
  );
}
