import { NextResponse } from 'next/server';
import { sendPasswordReset } from '@/lib/auth/confirmation';
import { rateLimit, clientIp } from '@/lib/rate-limit';
import { routing } from '@/i18n/routing';
import type { Locale } from '@/types';

/**
 * Password-reset request. Replaces the browser's resetPasswordForEmail(),
 * which routed through Supabase's test-only SMTP.
 *
 * This endpoint always answers { ok: true }, whatever happened. Reporting
 * "no such user" would turn it into an oracle for which addresses hold
 * accounts; the real outcome goes to the function log instead.
 */

export const dynamic = 'force-dynamic';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function POST(req: Request) {
  const ip = clientIp(req);
  const limited = rateLimit(`reset:${ip}`, 5, 60 * 60 * 1000);
  if (!limited.allowed) {
    return NextResponse.json(
      { error: 'rate_limited' },
      { status: 429, headers: { 'Retry-After': String(limited.retryAfter) } },
    );
  }

  const body = await req.json().catch(() => null);
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const locale: Locale = routing.locales.includes(body?.locale as Locale) ? (body.locale as Locale) : 'en';

  if (!EMAIL_RE.test(email)) {
    // Still a 200: a 400 here would distinguish "malformed" from "unknown"
    // and hand an attacker a partial signal.
    return NextResponse.json({ ok: true });
  }

  // Second bucket, keyed on the address: stops one inbox being flooded from
  // rotating IPs, which the per-IP limit above can't see.
  const perEmail = rateLimit(`reset-addr:${email}`, 3, 60 * 60 * 1000);
  if (perEmail.allowed) {
    const sent = await sendPasswordReset(email, locale);
    if (!sent) console.error('[reset] no mail delivered for', email);
  }

  return NextResponse.json({ ok: true });
}
