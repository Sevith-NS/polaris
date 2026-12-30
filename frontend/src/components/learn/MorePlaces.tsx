import { ArrowUpRight } from '@/components/ui/icons';
import { PLACES } from '@/lib/learn/places';

/** Free courses, books, and communities away from Polaris, grouped by topic. */
export function MorePlaces() {
  return (
    <section aria-labelledby="more-places" className="mt-20">
      <h2 id="more-places" className="text-h2 font-light tracking-[-0.02em]">More places to learn</h2>
      <p className="mt-2 max-w-[62ch] text-body-sm text-fg-2">
        All of them are free. Strangers write on Reddit. Read them for how people think, not for what to buy.
      </p>
      <div className="mt-9 grid gap-x-12 gap-y-10 md:grid-cols-2 xl:grid-cols-3">
        {PLACES.map((g) => (
          <div key={g.name}>
            <h3 className="mb-2 text-body-sm font-normal text-fg-3">{g.name}</h3>
            <ul className="divide-y divide-white/[0.08] border-t border-white/[0.08]">
              {g.places.map((p) => (
                <li key={p.url}>
                  <a href={p.url} target="_blank" rel="noreferrer" className="group flex min-h-14 items-start gap-4 py-3">
                    <span className="min-w-0 flex-1">
                      <span className="block text-body-sm font-medium underline-offset-4 group-hover:underline">{p.name}</span>
                      <span className="mt-0.5 block text-caption text-fg-2">{p.says}</span>
                    </span>
                    <ArrowUpRight size={14} className="mt-1 shrink-0 text-fg-3 group-hover:text-fg" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
