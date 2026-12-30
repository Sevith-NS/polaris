'use client';

import './globals.css';
import { Button } from '@/components/ui/Button';

/**
 * The last resort, for a crash outside the signed-in pages or in the root
 * layout. It replaces that layout, so it brings its own document and styles.
 */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  const ref = (error as { digest?: string } | null)?.digest;
  return (
    <html lang="en">
      <body>
        <title>Something went wrong · Polaris</title>
        <main role="alert" className="ambient flex min-h-[100dvh] flex-col items-center justify-center gap-6 px-4 py-10 text-center">
          <h1 className="text-h2 text-fg">Polaris stopped working</h1>
          <p className="max-w-sm text-body-sm text-fg-2">
            Something went wrong on our side. Nothing you saved was lost. Try again, or come back in a few minutes.
            {ref && ` Reference ${ref}.`}
          </p>
          <Button onClick={retry}>Try again</Button>
        </main>
      </body>
    </html>
  );
}
