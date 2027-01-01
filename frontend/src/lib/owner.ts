import { createHmac, scryptSync, timingSafeEqual } from 'node:crypto';

/*
 * The owner's way into the paid part while it's closed to everybody else (docs/ARCHITECTURE.md §5.5).
 * OWNER_KEY holds a salt and a hash of the owner's access key and password. It's only on a computer where
 * `npm run owner-key` was run. Without it nobody gets in, which is how the live site runs.
 * Unlocking gives the browser a pass that ends after 30 days. The API checks the same pass (flint_api/security.py).
 */
export const PASS_COOKIE = 'polaris_pass';
export const PASS_HEADER = 'x-polaris-pass';
export const DAYS = 30;
const START = '/institutions';

function read(setting: string | undefined): { salt: Buffer; hash: Buffer } | null {
  const [, salt, hash] = /^s1\.([\w-]{22})\.([\w-]{43})$/.exec(setting ?? '') ?? [];
  return salt && hash ? { salt: Buffer.from(salt, 'base64url'), hash: Buffer.from(hash, 'base64url') } : null;
}
const same = (a: Buffer, b: Buffer) => a.length === b.length && timingSafeEqual(a, b);
const sign = (hash: Buffer, until: string) => createHmac('sha256', hash).update(`polaris-owner-pass:${until}`).digest('base64url');

/** Slow on purpose, about a tenth of a second, so guessing gets nowhere. scripts/owner-key.mjs makes the hash the same way. */
export function isOwner(setting: string | undefined, accessKey: string, password: string): boolean {
  const known = read(setting);
  if (!known || !accessKey || !password) return false;
  return same(scryptSync(`${accessKey.trim()}\n${password}`, known.salt, 32, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }), known.hash);
}

/** A pass that starts now. It's signed with the hash, so a new password ends every older pass. */
export function passFor(setting: string | undefined, now = Date.now()): string {
  const known = read(setting);
  if (!known) throw new Error('OWNER_KEY is missing or has a mistake in it. Run `npm run owner-key` again.');
  const until = String(Math.floor(now / 1000) + DAYS * 86_400);
  return `${until}.${sign(known.hash, until)}`;
}

/** When a pass ends, or null when it isn't good. */
export function goodPass(setting: string | undefined, pass: string | undefined, now = Date.now()): Date | null {
  const known = read(setting);
  const [, until, mac] = /^([1-9]\d{0,11})\.([\w-]{43})$/.exec(pass ?? '') ?? [];
  if (!known || !until || !mac || !same(Buffer.from(mac), Buffer.from(sign(known.hash, until)))) return null;
  const ends = new Date(Number(until) * 1000);
  return ends.getTime() > now ? ends : null;
}

/** 5 wrong tries in 15 minutes, then a wait. Kept in memory, because there's one server and one owner. */
export class Tries {
  private wrongs: number[] = [];
  allowed(now = Date.now()): boolean {
    this.wrongs = this.wrongs.filter((at) => now - at < 15 * 60_000);
    return this.wrongs.length < 5;
  }
  wrong(now = Date.now()) { this.wrongs.push(now); }
  right() { this.wrongs = []; }
}

/** Where to go after unlocking. Only ever a page of Polaris, whatever the address says. */
export const safeNext = (asked: string | null) => (asked && /^\/[a-z][\w\-./?=&%^]*$/i.test(asked) && !asked.startsWith('/unlock') ? asked : START);
