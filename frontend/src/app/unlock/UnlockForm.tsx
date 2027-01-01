'use client';

import { startTransition, useActionState } from 'react';
import { Button } from '@/components/ui/Button';
import { describedBy, Field, inputClass } from '@/components/ui/Field';
import { unlock } from './unlock';

/** `next` is the page to go on to. After a mistake both boxes keep what was typed, which a form's own action would clear. */
export function UnlockForm({ next }: { next: string }) {
  const [answer, send, sending] = useActionState(unlock, null);
  return (
    <form action={send} className="mt-6 flex flex-col gap-5" onSubmit={(e) => {
      e.preventDefault();
      const form = new FormData(e.currentTarget);
      startTransition(() => send(form));
    }}>
      <input type="hidden" name="next" value={next} />
      <Field id="access-key" label="Access key">
        <input id="access-key" name="accessKey" required className={inputClass} autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} />
      </Field>
      <Field id="password" label="Password" error={answer?.error}>
        <input id="password" name="password" type="password" required className={inputClass} autoComplete="current-password"
               aria-invalid={answer ? true : undefined} aria-describedby={answer ? describedBy('password', true) : undefined} />
      </Field>
      <Button type="submit" loading={sending}>Unlock</Button>
    </form>
  );
}
