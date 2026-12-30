import { ArrowUpRight } from '@/components/ui/icons';
import type { Thread } from '@/types/learn';

/** Reddit threads and communities picked by hand. They open on Reddit, because Reddit's rules don't let other apps show them freely. */
export function TalkAboutIt({ threads }: { threads: Thread[] }) {
  if (!threads.length) return null;
  return (
    <div className="mt-7 border-t border-white/10 pt-6">
      <h2 className="text-body font-medium">Talk about it</h2>
      <p className="mt-1 text-body-sm text-fg-2">Strangers write these. Read them for how people think, not for what to buy.</p>
      <ul className="mt-1 divide-y divide-white/[0.08]">
        {threads.map((t) => (
          <li key={t.url}>
            <a href={t.url} target="_blank" rel="noreferrer" className="group flex min-h-11 flex-wrap items-center gap-x-6 gap-y-0.5 py-2.5 text-body-sm">
              <span className="min-w-0 flex-1 basis-64 text-fg underline-offset-4 group-hover:underline">{t.title}</span>
              <span className="flex items-center gap-1.5 text-fg-2 group-hover:text-fg">{t.where} on Reddit <ArrowUpRight size={14} /></span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
