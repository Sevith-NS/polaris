import { Suspense, type ReactNode } from 'react';
import AIAssistant from '@/components/AIAssistant';
import { ToastProvider } from '@/components/ui/Toast';
import { PortfolioProvider } from '@/context/PortfolioContext';
import type { Profile } from '@/types/api';
import { AppShell } from './AppShell';
import { UserStorage } from './UserStorage';

/** The app around a page for somebody who is signed in. Without a `profile` (the API was slow), PortfolioProvider asks again. */
export function SignedInFrame({ userId, profile, locked, children }: { userId: string; profile: Profile | null; locked: boolean; children: ReactNode }) {
  return (
    <UserStorage userId={userId}>
      <ToastProvider>
        <PortfolioProvider initialProfile={profile}>
          <AppShell locked={locked}>{children}</AppShell>
          <Suspense fallback={null}>
            <AIAssistant />
          </Suspense>
        </PortfolioProvider>
      </ToastProvider>
    </UserStorage>
  );
}
