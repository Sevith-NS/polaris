import 'server-only';
import { auth } from '@clerk/nextjs/server';
import { cache } from 'react';
import type { Profile } from '@/types/api';
import { serverGet } from '../server-api';

/**
 * Who is looking at Learn, which is open without an account. `inApp` people get
 * the app's own frame. Somebody who hasn't finished setting up doesn't, because
 * every other page would send them away. Asked once for the layout and the page.
 */
export const viewer = cache(async () => {
  const { userId } = await auth();
  if (!userId) return { userId, inApp: false as const };
  const profile = await serverGet<Profile>('/api/me', { timeout: 1500 }); // null when the API is slow, as in app/(app)/layout.tsx
  return profile?.onboarded === false ? { userId, inApp: false as const } : { userId, profile, inApp: true as const };
});
