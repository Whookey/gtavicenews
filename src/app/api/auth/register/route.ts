import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { resendConfirmation, sendSignupConfirmation } from '@/lib/auth/confirmation';
import { rateLimit, clientIp } from '@/lib/rate-limit';
import { routing } from '@/i18n/routing';
import type { Locale } from '@/types';

/**
 * Registration + confirmation mail, entirely server-side.
 *
 * Why this doesn't use the browser's sb.auth.signUp(): that path sends mail
 * through Supabase's built-in SMTP, which is rate-limited to a handful of
 * messages per hour and documented as test-only — the reason confirmation
 * mail stopped arriving. Here we mint the confirmation token with the admin
 * API and deliver it ourselves through Resend, so the mail is branded,
 * localized, and actually delivered.
 *
 * The link points at our own domain (/[locale]/auth/callback), not Supabase's
 * /auth/v1/verify endpoint. That keeps the visible URL on-brand, avoids a
 * cross-domain redirect hop that some mail clients flag, and lets the
 * callback establish the session cookie server-side.
 */

export const dynamic = 'force-dynamic';

const USERNAME_RE = /^[a-zA-Z0-9_]{3,24}$/;
// Intentionally permissive — real validation is the confirmation mail landing.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function normalizeLocale(value: unknown): Locale {
  return routing.locales.includes(value as Locale) ? (value as Locale) : 'en';
}

export async function POST(req: Request) {
  const ip = clientIp(req);

  // 5 signups per IP per hour: generous for a shared network, tight enough
  // that nobody scripts inbox spam through us.
  const limited = rateLimit(`register:${ip}`, 5, 60 * 60 * 1000);
  if (!limited.allowed) {
    return NextResponse.json(
      { error: 'rate_limited' },
      { status: 429, headers: { 'Retry-After': String(limited.retryAfter) } },
    );
  }

  const body = await req.json().catch(() => null);
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body?.password === 'string' ? body.password : '';
  const username = typeof body?.username === 'string' ? body.username.trim().toLowerCase() : '';
  const displayName = typeof body?.displayName === 'string' ? body.displayName.trim().slice(0, 50) : '';
  const locale = normalizeLocale(body?.locale);

  if (!EMAIL_RE.test(email)) return NextResponse.json({ error: 'invalid_email' }, { status: 400 });
  if (!USERNAME_RE.test(username)) return NextResponse.json({ error: 'invalid_username' }, { status: 400 });
  if (password.length < 8) return NextResponse.json({ error: 'weak_password' }, { status: 400 });

  const sb = createAdminClient();

  // Username uniqueness is enforced by a DB constraint too; checking first
  // just turns a raw constraint error into a field-specific message.
  const { data: taken } = await sb
    .from('profiles')
    .select('id')
    .ilike('username', username)
    .maybeSingle();

  if (taken) return NextResponse.json({ error: 'username_taken' }, { status: 409 });

  const { data: link, error: linkErr } = await sb.auth.admin.generateLink({
    type: 'signup',
    email,
    password,
    options: {
      data: { username, display_name: displayName || username },
    },
  });

  if (linkErr || !link?.properties?.hashed_token) {
    const message = linkErr?.message ?? 'no token returned';

    // An address that already exists lands here. Two sub-cases matter:
    // never-confirmed (the user is stuck and should get a fresh link) and
    // already-confirmed (a genuine duplicate). Resolve which, so a stuck user
    // isn't permanently locked out by their own earlier attempt.
    if (/already been registered|already registered|already exists/i.test(message)) {
      const { data: list } = await sb.auth.admin.listUsers({ page: 1, perPage: 1000 });
      const existing = list?.users.find(u => u.email?.toLowerCase() === email);

      if (existing && !existing.email_confirmed_at) {
        const resent = await resendConfirmation(email, locale);
        // Same success shape as a fresh signup — the user just sees "check
        // your mail", which is exactly what happened.
        return resent
          ? NextResponse.json({ ok: true, emailSent: true })
          : NextResponse.json({ error: 'email_failed' }, { status: 502 });
      }
      return NextResponse.json({ error: 'email_taken' }, { status: 409 });
    }

    console.error('[register] generateLink failed:', message);
    return NextResponse.json({ error: 'signup_failed' }, { status: 500 });
  }

  const sent = await sendSignupConfirmation(email, locale, link.properties.hashed_token);

  if (!sent) {
    // The auth user exists but is unreachable. Remove it so the address is
    // free to try again rather than leaving a permanently unconfirmable
    // ghost account that blocks re-registration.
    if (link.user?.id) await sb.auth.admin.deleteUser(link.user.id).catch(() => {});
    return NextResponse.json({ error: 'email_failed' }, { status: 502 });
  }

  return NextResponse.json({ ok: true, emailSent: true });
}
