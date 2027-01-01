'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { canUnlock } from '@/lib/access';
import { DAYS, isOwner, PASS_COOKIE, passFor, safeNext, Tries } from '@/lib/owner';

export type Answer = { error: string } | null;

const tries = new Tries();
const typed = (form: FormData, name: string) => { const value = form.get(name); return typeof value === 'string' ? value : ''; };

/** Checks the owner's key and password, and gives this browser a pass for 30 days (docs/ARCHITECTURE.md §5.5). */
export async function unlock(_: Answer, form: FormData): Promise<Answer> {
  if (!canUnlock()) redirect('/institutions');
  const accessKey = typed(form, 'accessKey');
  const password = typed(form, 'password');
  if (!accessKey.trim() || !password) return { error: 'Enter both your access key and your password.' };
  if (!tries.allowed()) return { error: 'That was 5 wrong tries. Wait 15 minutes, then try again.' };
  if (!isOwner(process.env.OWNER_KEY, accessKey, password)) {
    tries.wrong();
    return { error: 'That doesn’t match. Check your access key and your password, then try again.' };
  }
  tries.right();
  (await cookies()).set({
    name: PASS_COOKIE, value: passFor(process.env.OWNER_KEY), path: '/', maxAge: DAYS * 86_400,
    httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production',
  });
  redirect(safeNext(typed(form, 'next')));
}

/** Back to what everybody else sees. */
export async function lock(): Promise<void> {
  (await cookies()).delete(PASS_COOKIE);
  redirect('/institutions');
}
