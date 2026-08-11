import { createAdminClient } from '../supabase/admin';
import { sendEmail } from '../email/resend';
import { confirmationEmail, passwordResetEmail } from '../email/templates';
import { SITE_URL } from '../seo';
import type { Locale } from '../../types';

/**
 * Builds and sends the two account emails, sharing one link shape.
 *
 * Every link points at /[locale]/auth/callback on our own domain carrying a
 * token_hash, which the callback redeems with verifyOtp(). Supabase's own
 * action_link would work too, but it bounces through the Supabase domain and
 * lands via the implicit flow (tokens in the URL fragment) — invisible to the
 * server, so no session cookie. Redeeming the hash ourselves means the user
 * arrives already signed in.
 */

function callbackUrl(locale: Locale, tokenHash: string, type: string, next: string): string {
  const params = new URLSearchParams({ token_hash: tokenHash, type, next });
  return `${SITE_URL}/${locale}/auth/callback?${params.toString()}`;
}

/**
 * Re-sends account confirmation to an address that already exists but was
 * never confirmed.
 *
 * Uses a magiclink rather than a signup link on purpose: regenerating a
 * signup link requires the account password, which we correctly do not have.
 * Redeeming a magiclink stamps email_confirmed_at just the same, so the
 * account ends up in the identical state.
 */
export async function resendConfirmation(email: string, locale: Locale): Promise<boolean> {
  const sb = createAdminClient();

  const { data, error } = await sb.auth.admin.generateLink({ type: 'magiclink', email });
  if (error || !data?.properties?.hashed_token) {
    console.error('[auth-mail] magiclink generation failed:', error?.message);
    return false;
  }

  const url = callbackUrl(locale, data.properties.hashed_token, 'magiclink', `/${locale}`);
  const mail = confirmationEmail(locale, url, SITE_URL);
  const { ok } = await sendEmail({ to: email, subject: mail.subject, html: mail.html, text: mail.text });
  return ok;
}

/** Sends the confirmation mail for a brand-new signup token. */
export async function sendSignupConfirmation(
  email: string,
  locale: Locale,
  tokenHash: string,
): Promise<boolean> {
  const url = callbackUrl(locale, tokenHash, 'signup', `/${locale}`);
  const mail = confirmationEmail(locale, url, SITE_URL);
  const { ok } = await sendEmail({ to: email, subject: mail.subject, html: mail.html, text: mail.text });
  return ok;
}

/** Sends the password-reset mail, landing on the update-password screen. */
export async function sendPasswordReset(email: string, locale: Locale): Promise<boolean> {
  const sb = createAdminClient();

  const { data, error } = await sb.auth.admin.generateLink({ type: 'recovery', email });
  if (error || !data?.properties?.hashed_token) {
    // Includes "user not found" — the caller still shows a success screen so
    // this endpoint can't be used to probe which addresses are registered.
    console.error('[auth-mail] recovery generation failed:', error?.message);
    return false;
  }

  const url = callbackUrl(locale, data.properties.hashed_token, 'recovery', `/${locale}/auth/update-password`);
  const mail = passwordResetEmail(locale, url, SITE_URL);
  const { ok } = await sendEmail({ to: email, subject: mail.subject, html: mail.html, text: mail.text });
  return ok;
}
