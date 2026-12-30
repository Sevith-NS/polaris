import { stillOf } from '@/lib/sneak-peek';

/**
 * A still picture of a locked page (public/sneak-peek). The night was taken out of it, and its light is added to this page's own,
 * so it has no edges. An `isolate` around it would bring them back, because then it can't reach the page's background.
 */
export function Still({ id }: { id: string }) {
  const still = stillOf(id);
  if (!still) return null;
  const [width, height] = still.wide;
  const [phoneWidth, phoneHeight] = still.phone;
  return (
    <figure className="min-w-0">
      <picture>
        <source media="(max-width: 639px)" srcSet={`/sneak-peek/${id}-phone.webp`} width={phoneWidth} height={phoneHeight} />
        <img src={`/sneak-peek/${id}-wide.webp`} width={width} height={height} alt={still.alt} fetchPriority="high" className="h-auto w-full max-w-[56rem] mix-blend-plus-lighter" />
      </picture>
      <figcaption className="mt-2 max-w-prose text-caption text-fg-3">{still.caption ?? 'A picture of the game.'}</figcaption>
    </figure>
  );
}
