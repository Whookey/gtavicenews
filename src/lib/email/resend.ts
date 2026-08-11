import { Resend } from 'resend';

/**
 * Transactional email via Resend.
 *
 * Why not Supabase's built-in mailer: the default Supabase SMTP is capped at a
 * handful of messages per hour and is explicitly documented as "for testing
 * only". That cap is why confirmation mail silently stopped reaching new
 * registrations. Resend gives us real deliverability plus control over the
 * template, so the mail is branded and localized instead of a bare default.
 *
 * Every function here is server-only — RESEND_API_KEY must never reach the
 * browser bundle.
 */

let cached: Resend | null = null;

function getClient(): Resend | null {
  const key = process.env.RESEND_API_KEY;
  if (!key) return null;
  cached ??= new Resend(key);
  return cached;
}

/**
 * The From address only needs its *domain* verified in Resend — no mailbox
 * has to exist behind noreply@, and nothing is ever delivered to it.
 *
 * Reply-To is the opposite: it must be an inbox somebody actually reads,
 * because hitting Reply in a mail client sends there. Pointing it at an
 * address with no mailbox means every reply bounces back at the user. It
 * defaults to the same address the contact page publishes, so the two can't
 * drift apart.
 */
const FROM = process.env.EMAIL_FROM ?? 'GTAViceNews <noreply@gtavicenews.com>';
const REPLY_TO = process.env.EMAIL_REPLY_TO ?? 'emirhantorlak811@gmail.com';

export interface SendResult {
  ok: boolean;
  /** Present only on failure — safe to log, never surfaced to the browser. */
  error?: string;
}

export async function sendEmail(opts: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<SendResult> {
  const client = getClient();
  if (!client) {
    // Deliberately soft: a missing key must not take down registration. The
    // caller decides what to tell the user; this just makes the cause loud in
    // the function logs.
    console.error('[email] RESEND_API_KEY is not set — no mail sent to', opts.to);
    return { ok: false, error: 'RESEND_API_KEY missing' };
  }

  try {
    const { error } = await client.emails.send({
      from: FROM,
      to: opts.to,
      replyTo: REPLY_TO,
      subject: opts.subject,
      html: opts.html,
      text: opts.text,
    });

    if (error) {
      console.error('[email] Resend rejected the send:', error.message);
      return { ok: false, error: error.message };
    }
    return { ok: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('[email] Send threw:', message);
    return { ok: false, error: message };
  }
}

export function isEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY);
}
