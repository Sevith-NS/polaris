'use client';

import { Button, ButtonLink } from '@/components/ui/Button';

/** A signed-in page that crashed. The shell around it still works, so people can move on. */
export default function PageError({ error, retry }: { error: unknown; retry: () => void }) {
  const ref = (error as { digest?: string } | null)?.digest;
  return (
    <section role="alert" className="glass mx-auto flex w-full max-w-xl flex-col gap-4 rounded-2xl p-5 md:p-6">
      <h1 className="text-h3 font-medium">This page stopped working</h1>
      <p className="text-body-sm text-fg-2">
        Something went wrong while showing it. Nothing you saved was lost. Try again, or go to Home.
        {ref && ` Reference ${ref}.`}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button onClick={retry}>Try again</Button>
        <ButtonLink href="/home" variant="secondary">Go to Home</ButtonLink>
      </div>
    </section>
  );
}
