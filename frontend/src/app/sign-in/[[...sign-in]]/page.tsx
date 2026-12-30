import { SignIn } from '@clerk/nextjs';
import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalLinks } from '@/app/legal/LegalLinks';
import { Wordmark } from '@/components/shell/Wordmark';
import { DISCLAIMER } from '@/lib/legal';

export const metadata: Metadata = { title: 'Sign in' };

export default function SignInPage() {
  return (
    <div className="ambient flex min-h-[100dvh] flex-col items-center gap-8 px-4 py-10">
      <Link href="/" aria-label="Polaris home"><Wordmark /></Link>
      <SignIn fallbackRedirectUrl="/home" signUpUrl="/sign-up" />
      <div className="flex flex-col items-center gap-1">
        <p className="max-w-sm text-center text-caption text-fg-3">{DISCLAIMER}</p>
        <LegalLinks />
      </div>
    </div>
  );
}
