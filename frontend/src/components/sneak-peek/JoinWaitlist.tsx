'use client';

import { useActionState, type ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { joinWaitlist, type Answer } from './join';
import { Joined } from './Joined';

/** The button is gone once it worked, so the keyboard moves on to the words that took its place. */
export function JoinWaitlist({ children }: { children: ReactNode }) {
  // Without a network the request never gets to joinWaitlist, so its own words can't help.
  const [answer, join, joining] = useActionState<Answer>(() => joinWaitlist().catch(() => ({ error: 'That didn’t reach us. Try again in a minute.' })), null);
  if (answer?.joined) return <Joined ref={(words) => words?.focus({ preventScroll: true })} />;
  return (
    <form action={join}>
      {children}
      <Button type="submit" loading={joining} className="w-full">Join the waitlist</Button>
      {answer?.error && <p role="alert" className="mt-3 text-body-sm text-fg">{answer.error}</p>}
    </form>
  );
}
