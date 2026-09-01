import { cookies } from 'next/headers';
import { createHmac, timingSafeEqual, randomBytes } from 'crypto';

/**
 * Admin authentication.
 *
 * A single operator, one shared secret, a signed cookie. V1 ran admin auth
 * through Supabase accounts with an `is_admin` flag on `profiles` — a whole
 * user system, an email provider and a password-reset flow maintained for one
 * person, on a site that otherwise has no accounts at all.
 *
 * The token is an HMAC over an expiry, so it is verifiable without storing
 * sessions anywhere and cannot be forged without ADMIN_SECRET.
 */

const COOKIE = 'gvn_admin';
const MAX_AGE_SECONDS = 12 * 3600;

function secret(): string | null {
  return process.env.ADMIN_SECRET ?? null;
}

function sign(payload: string): string {
  return createHmac('sha256', secret() ?? '').update(payload).digest('hex');
}

/** Constant-time compare — a plain `===` on a MAC leaks it a byte at a time. */
function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ba.length !== bb.length) return false;
  return timingSafeEqual(ba, bb);
}

export function verifyPassword(supplied: string): boolean {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected || expected.length < 12) return false;
  if (supplied.length !== expected.length) return false;
  return safeEqual(supplied, expected);
}

export function issueToken(): string {
  const expires = Date.now() + MAX_AGE_SECONDS * 1000;
  // A nonce makes each token distinct even within the same millisecond, so a
  // reissued token cannot collide with one that is being revoked.
  const payload = `${expires}.${randomBytes(8).toString('hex')}`;
  return `${payload}.${sign(payload)}`;
}

export function verifyToken(token: string | undefined): boolean {
  if (!token || !secret()) return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;

  const [expires, nonce, mac] = parts;
  if (!safeEqual(mac, sign(`${expires}.${nonce}`))) return false;
  return Number(expires) > Date.now();
}

export async function isAdmin(): Promise<boolean> {
  const jar = await cookies();
  return verifyToken(jar.get(COOKIE)?.value);
}

export async function setAdminCookie(): Promise<void> {
  const jar = await cookies();
  jar.set(COOKIE, issueToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function clearAdminCookie(): Promise<void> {
  const jar = await cookies();
  jar.delete(COOKIE);
}

export { COOKIE as ADMIN_COOKIE };
