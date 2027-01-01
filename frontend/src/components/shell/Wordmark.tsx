import clsx from 'clsx';
import Image from 'next/image';

/** The logo. On its own, so a public page that shows it doesn't load the signed-in frame. It is a link nearly everywhere, so it is as tall as a finger needs. */
export function Wordmark({ className, compact = false, large = false }: { className?: string; compact?: boolean; large?: boolean }) {
  const mark = large ? 40 : 28;
  return (
    <span className={clsx('flex items-center text-fg', large ? 'gap-3' : 'min-h-11 gap-2.5', className)}>
      <Image src="/polaris-mark.png" alt="" width={mark} height={mark} priority />
      <span className={clsx('font-medium tracking-[-0.03em]', large ? 'text-[26px] leading-none md:text-[28px]' : 'text-h4', compact && 'sr-only')}>Polaris</span>
    </span>
  );
}
