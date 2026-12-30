import clsx from 'clsx';

/** Privacy and Terms, in a new tab so nothing typed into the form above is lost. */
export function LegalLinks({ className }: { className?: string }) {
  return (
    <nav aria-label="Legal" className={clsx('flex gap-4 text-caption text-fg-2', className)}>
      {[['Privacy', '/legal/privacy'], ['Terms', '/legal/terms']].map(([label, href]) => (
        <a key={href} href={href} target="_blank" rel="noreferrer"
           className="inline-flex min-h-11 min-w-11 items-center justify-center hover:text-fg">
          {label}<span className="sr-only"> (opens in a new tab)</span>
        </a>
      ))}
    </nav>
  );
}
