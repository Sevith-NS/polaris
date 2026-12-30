/** When the background is the upright picture. LandingMotion asks for the other one when a phone is turned. */
export const PHONE = '(max-width: 767px) and (orientation: portrait)';
// Sharp screens and very wide ones get 4K, unless they're as low as a phone on its side. Phones get a picture made for an upright screen.
const LOOPS = [
  { file: 'still-2160', media: '(min-width: 768px) and (min-height: 600px) and (min-resolution: 1.5dppx), (min-width: 2200px)', hevc: 'hvc1.2.4.L150.90', av1: 'av01.0.12M.10' },
  { file: 'still-phone', media: PHONE, hevc: 'hvc1.2.4.L150.90', av1: 'av01.0.12M.10' },
  { file: 'still-1080', media: undefined, hevc: 'hvc1.2.4.L120.90', av1: 'av01.0.08M.10' },
];
const PLACE = 'pointer-events-none fixed inset-0 -z-20 size-full object-cover';

/**
 * The landing's background: one star stands still and the sky turns around it.
 * A 20 second loop with no seam, pinned behind every section (hero-video/still-point
 * draws it). LandingMotion plays it only when motion is allowed, and otherwise the
 * still picture stays. It also fades in the dim layer as the hero scrolls away, so
 * later text stays AA. preload="none": the file loads when play() asks for it, after
 * the page's scripts, and never for reduced-motion visitors. Browsers say yes to HEVC
 * only when the device plays it in hardware, so it comes first and AV1 covers the rest.
 */
export function HeroBackground() {
  return (
    <>
      <picture>
        <source media={PHONE} srcSet="/hero/still-phone.webp" />
        <img src="/hero/still-1920.webp" srcSet="/hero/still-1920.webp 1920w, /hero/still-2560.webp 2560w" sizes="100vw"
             alt="" fetchPriority="high" className={PLACE} />
      </picture>
      <video data-hero-video aria-hidden="true" muted loop playsInline preload="none" className={PLACE}>
        {LOOPS.flatMap(({ file, media, hevc, av1 }) => [
          <source key={`${file} hevc`} media={media} src={`/hero/${file}.hevc.mp4`} type={`video/mp4; codecs="${hevc}"`} />,
          <source key={`${file} av1`} media={media} src={`/hero/${file}.av1.mp4`} type={`video/mp4; codecs="${av1}"`} />,
        ])}
      </video>
      <div data-video-dim aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 bg-ink-0 opacity-0" />
    </>
  );
}
