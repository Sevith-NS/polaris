'use server';

import { auth, clerkClient, currentUser } from '@clerk/nextjs/server';

export type Answer = { joined?: true; error?: string } | null;

/** For somebody with an account: a note on their own record in Clerk. The owner lists those notes there (docs/ARCHITECTURE.md §5.5). */
export async function joinWaitlist(): Promise<Answer> {
  const { userId } = await auth();
  if (!userId) return { error: 'Your session has ended. Sign in again, then join.' };
  try {
    if ((await currentUser())?.privateMetadata.waitlist) return { joined: true }; // the first date says who was first
    const clerk = await clerkClient();
    await clerk.users.updateUserMetadata(userId, { privateMetadata: { waitlist: new Date().toISOString() } });
    return { joined: true };
  } catch {
    return { error: 'That didn’t reach us. Try again in a minute.' };
  }
}
