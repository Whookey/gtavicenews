import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { resendConfirmation } from '@/lib/auth/confirmation';
import { rateLimit, clientIp } from '@/lib/rate-limit';
import { routing } from '@/i18n/routing';
import type { Locale } from '@/types';

/**
 * Re-sends the confirmation mail for an account that exists but was never
 * confirmed — the escape hatch for a link that expired, got lost, or landed
 * in spam.
 *
 * Like /api/auth/reset, the response is always { ok: true } so it can't be
 * used to enumerate registered addresses. Mail only actually goes out for an
 * address that both exists and is still unconfirmed; a confirmed account
 * silently gets nothing, since re-confirming it would be meaningless.
 */

export const dynamic = 'force-dynamic';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function POST(req: Request) {
  const limited = rateLimit(`resend:${clientIp(req)}`, 5, 60 * 60 * 1000);
  if (!limited.allowed) {
    return NextResponse.json(
      { error: 'rate_limited' },
      { status: 429, headers: { 'Retry-After': String(limited.retryAfter) } },
    );
  }

  const body = await req.json().catch(() => null);
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const locale: Locale = routing.locales.includes(body?.locale as Locale) ? (body.locale as Locale) : 'en';

  if (!EMAIL_RE.test(email)) return NextResponse.json({ ok: true });

  const perEmail = rateLimit(`resend-addr:${email}`, 3, 60 * 60 * 1000);
  if (!perEmail.allowed) return NextResponse.json({ ok: true });

  const sb = createAdminClient();
  const { data: list } = await sb.auth.admin.listUsers({ page: 1, perPage: 1000 });
  const existing = list?.users.find(u => u.email?.toLowerCase() === email);

  if (existing && !existing.email_confirmed_at) {
    const sent = await resendConfirmation(email, locale);
    if (!sent) console.error('[resend-confirmation] delivery failed for', email);
  }

  return NextResponse.json({ ok: true });
}
