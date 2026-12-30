import type { ReactNode } from 'react';
import { AppFrame } from '@/components/learn/SignedIn';
import { PublicFrame } from '@/components/shell/PublicFrame';
import { unlocked } from '@/lib/access';
import { viewer } from '@/lib/learn/viewer';

/** Learn is open to everyone, without an invite. It's outside (app) for that reason. */
export default async function LearnLayout({ children }: { children: ReactNode }) {
  const who = await viewer();
  return who.inApp ? <AppFrame userId={who.userId} profile={who.profile} locked={!(await unlocked())}>{children}</AppFrame>
    : <PublicFrame userId={who.userId}>{children}</PublicFrame>;
}
