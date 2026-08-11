import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { routing } from '@/i18n/routing';
import type { EmailOtpType } from '@supabase/supabase-js';
import type { Locale } from '@/types';

/**
 * Redeems the token carried by confirmation and password-reset emails.
 *
 * verifyOtp() runs against the SSR client, so a successful redemption writes
 * the session cookies before we redirect — the user lands already signed in
 * rather than on a login form, which is the whole point of hosting the
 * callback ourselves instead of using Supabase's action_link.
 */

export const dynamic = 'force-dynamic';

const VALID_TYPES: EmailOtpType[] = ['signup', 'magiclink', 'recovery', 'email_change', 'invite'];

export async function GET(req: Request, ctx: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await ctx.params;
  const locale: Locale = routing.locales.includes(raw as Locale) ? (raw as Locale) : 'en';

  const url = new URL(req.url);
  const tokenHash = url.searchParams.get('token_hash');
  const type = url.searchParams.get('type') as EmailOtpType | null;
  const next = url.searchParams.get('next');

  // Only ever redirect to a path on this origin. Taking `next` verbatim would
  // make this an open redirect that any phishing mail could point offsite.
  const dest = next && next.startsWith('/') && !next.startsWith('//') ? next : `/${locale}`;

  const fail = (reason: string) =>
    NextResponse.redirect(new URL(`/${locale}/auth/login?error=${reason}`, url.origin));

  if (!tokenHash || !type || !VALID_TYPES.includes(type)) {
    return fail('invalid_link');
  }

  const sb = await createClient();
  const { error } = await sb.auth.verifyOtp({ token_hash: tokenHash, type });

  if (error) {
    // Overwhelmingly this is an expired or already-used link, which is a
    // normal thing for a real user to hit — give the UI enough to offer a
    // resend instead of a dead end.
    console.error('[auth/callback] verifyOtp failed:', error.message);
    return fail('expired_link');
  }

  return NextResponse.redirect(new URL(dest, url.origin));
}
