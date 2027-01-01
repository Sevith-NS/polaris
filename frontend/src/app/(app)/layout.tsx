import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { SignedInFrame } from '@/components/shell/SignedInFrame';
import { unlocked } from '@/lib/access';
import { serverGet } from '@/lib/server-api';
import type { Profile } from '@/types/api';

/**
 * Everything in (app) is signed-in only, enforced here on the server for every
 * page (not by URL pattern), and every data call is re-checked by the API.
 */
export default async function SignedInLayout({ children }: { children: ReactNode }) {
  const { userId } = await auth.protect();
  // A slow API (waking up, or down) must not leave the tab blank: past this the
  // page is sent without a profile, and PortfolioProvider asks again.
  const profile = await serverGet<Profile>('/api/me', { timeout: 1500 });
  // An API outage should not bounce people to onboarding; only a real "not yet".
  if (profile && !profile.onboarded) redirect('/onboarding');

  return <SignedInFrame userId={userId} profile={profile} locked={!(await unlocked())}>{children}</SignedInFrame>;
}
