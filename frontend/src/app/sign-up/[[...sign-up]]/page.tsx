import { SignUp } from '@clerk/nextjs';
import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalLinks } from '@/app/legal/LegalLinks';
import { Wordmark } from '@/components/shell/Wordmark';
import { DISCLAIMER } from '@/lib/legal';

export const metadata: Metadata = { title: 'Create your account' };

export default function SignUpPage() {
  return (
    <div className="ambient flex min-h-[100dvh] flex-col items-center gap-6 px-4 py-10">
      <Link href="/" aria-label="Polaris home"><Wordmark /></Link>
      <p className="max-w-sm text-center text-body-sm text-fg-2">
        Polaris is invite-only during the preview. Use the email address your invitation was sent to.
      </p>
      <SignUp fallbackRedirectUrl="/onboarding" signInUrl="/sign-in" />
      <div className="flex flex-col items-center gap-1">
        <p className="max-w-sm text-center text-caption text-fg-3">{DISCLAIMER}</p>
        <LegalLinks />
      </div>
    </div>
  );
}
