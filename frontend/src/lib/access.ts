import 'server-only';
import { auth, currentUser } from '@clerk/nextjs/server';
import { cookies } from 'next/headers';
import { cache } from 'react';
import { PAID_HERE } from '@/paid/here';
import { goodPass, PASS_COOKIE } from './owner';
import type { Standing } from './sneak-peek';

/** Whether this computer has a way in at all: the paid part is here, and the owner has made a key. */
export const canUnlock = () => PAID_HERE && Boolean(process.env.OWNER_KEY);

/** When the owner's pass in this browser ends. Null for everybody else. */
export const passEnds = cache(async () => (canUnlock() ? goodPass(process.env.OWNER_KEY, (await cookies()).get(PASS_COOKIE)?.value) : null));
export const unlocked = async () => (await passEnds()) !== null;

/** What somebody can do on a locked page. Only locked pages call this, because it asks Clerk whether they joined before. */
export const standing = cache(async (): Promise<Standing> => {
  const { userId } = await auth();
  if (!userId) return 'signed-out';
  const joined = await Promise.race([
    currentUser().then((person) => Boolean(person?.privateMetadata.waitlist), () => false),
    new Promise<boolean>((done) => { setTimeout(done, 1500, false); }), // Clerk's client never gives up by itself
  ]);
  return joined ? 'joined' : 'join';
});
