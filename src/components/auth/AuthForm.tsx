'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';
import type { Locale } from '@/types';

interface AuthFormProps {
  mode: 'login' | 'register';
  locale: Locale;
  redirectTo?: string;
}

/** Maps an API error code onto a translated message. */
function messageFor(code: string, t: (key: string) => string): string {
  switch (code) {
    case 'email_taken': return t('emailTaken');
    case 'username_taken': return t('usernameTaken');
    case 'invalid_username': return t('usernameInvalid');
    case 'weak_password': return t('passwordTooShort');
    case 'invalid_email': return t('emailRequired');
    case 'rate_limited': return t('rateLimited');
    case 'email_failed': return t('emailFailed');
    case 'email_not_confirmed': return t('emailNotConfirmed');
    default: return t('invalidCredentials');
  }
}

export default function AuthForm({ mode, locale, redirectTo }: AuthFormProps) {
  const t = useTranslations('auth');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  // Set when login is refused because the address was never confirmed — the
  // one error the user can actually resolve from this screen.
  const [needsConfirm, setNeedsConfirm] = useState(false);
  const [resent, setResent] = useState(false);

  const dest = redirectTo ?? `/${locale}`;

  async function resendConfirmation() {
    setResent(true);
    await fetch('/api/auth/resend-confirmation', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, locale }),
    }).catch(() => {});
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNeedsConfirm(false);
    setLoading(true);

    if (mode === 'login') {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: email, password }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        const code = typeof data?.error === 'string' ? data.error : '';
        // Only offer the resend button when we know the address is real and
        // merely unconfirmed; showing it on a bad password would leak that
        // the account exists.
        if (code === 'email_not_confirmed' && email.includes('@')) setNeedsConfirm(true);
        setError(messageFor(code, t));
        setLoading(false);
        return;
      }
      window.location.href = dest;
      return;
    }

    // Register — mirrored server-side; these checks only save a round trip.
    if (username.length < 3) {
      setError(t('usernameTooShort'));
      setLoading(false);
      return;
    }
    if (!/^[a-zA-Z0-9_]+$/.test(username)) {
      setError(t('usernameInvalid'));
      setLoading(false);
      return;
    }
    if (password.length < 8) {
      setError(t('passwordTooShort'));
      setLoading(false);
      return;
    }

    // Server-side on purpose: minting the confirmation token and sending it
    // through Resend both need the service-role key, which must never reach
    // the browser.
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email,
        password,
        username: username.toLowerCase(),
        displayName: displayName || username,
        locale,
      }),
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(messageFor(typeof data?.error === 'string' ? data.error : '', t));
      setLoading(false);
      return;
    }

    setSuccess(true);
    setLoading(false);
  }

  if (success) {
    return (
      <div className="text-center py-8">
        <div className="text-5xl mb-4" aria-hidden>📬</div>
        <h2 className="font-display text-2xl text-neon-yellow mb-2">{t('checkEmail')}</h2>
        <p className="text-ink-muted text-sm leading-relaxed">
          {t('checkEmailBody')} <strong className="text-ink break-all">{email}</strong>
        </p>
        <p className="text-ink-muted/70 text-xs mt-4">{t('checkSpam')}</p>
        <button
          type="button"
          onClick={resendConfirmation}
          disabled={resent}
          className="btn-ghost text-sm mt-5 px-5 py-2 disabled:opacity-50"
        >
          {resent ? t('resendSent') : t('resendEmail')}
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {mode === 'register' && (
        <>
          <div>
            <label className="block text-xs font-mono uppercase tracking-widest text-ink-muted mb-1.5">
              {t('username')}
            </label>
            <input
              type="text"
              value={username}
              onChange={e => setUsername(e.target.value.replace(/[^a-zA-Z0-9_]/g, ''))}
              maxLength={24}
              required
              className={cn(
                'w-full bg-bg-card border border-white/10 rounded-xl px-4 py-3 text-ink',
                'placeholder:text-ink-muted/50 focus:outline-none focus:border-neon-cyan/60',
                'focus:ring-1 focus:ring-neon-cyan/20 transition-colors'
              )}
              placeholder="vice_city_legend"
            />
            <p className="text-[0.65rem] text-ink-muted mt-1">Letters, numbers, and underscores only</p>
          </div>
          <div>
            <label className="block text-xs font-mono uppercase tracking-widest text-ink-muted mb-1.5">
              {t('displayName')}
            </label>
            <input
              type="text"
              value={displayName}
              onChange={e => setDisplayName(e.target.value)}
              maxLength={50}
              className={cn(
                'w-full bg-bg-card border border-white/10 rounded-xl px-4 py-3 text-ink',
                'placeholder:text-ink-muted/50 focus:outline-none focus:border-neon-cyan/60',
                'focus:ring-1 focus:ring-neon-cyan/20 transition-colors'
              )}
              placeholder="Your display name"
            />
          </div>
        </>
      )}

      <div>
        <label className="block text-xs font-mono uppercase tracking-widest text-ink-muted mb-1.5">
          {mode === 'login' ? t('emailOrUsername') : t('email')}
        </label>
        <input
          type={mode === 'login' ? 'text' : 'email'}
          value={email}
          onChange={e => setEmail(e.target.value)}
          required
          className={cn(
            'w-full bg-bg-card border border-white/10 rounded-xl px-4 py-3 text-ink',
            'placeholder:text-ink-muted/50 focus:outline-none focus:border-neon-cyan/60',
            'focus:ring-1 focus:ring-neon-cyan/20 transition-colors'
          )}
          placeholder={mode === 'login' ? 'you@example.com or vice_city_legend' : 'you@example.com'}
        />
      </div>

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="block text-xs font-mono uppercase tracking-widest text-ink-muted">
            {t('password')}
          </label>
          {mode === 'login' && (
            <a href={`/${locale}/auth/reset`} className="text-xs text-neon-cyan hover:underline">
              {t('forgotPassword')}
            </a>
          )}
        </div>
        <input
          type="password"
          value={password}
          onChange={e => setPassword(e.target.value)}
          required
          className={cn(
            'w-full bg-bg-card border border-white/10 rounded-xl px-4 py-3 text-ink',
            'placeholder:text-ink-muted/50 focus:outline-none focus:border-neon-cyan/60',
            'focus:ring-1 focus:ring-neon-cyan/20 transition-colors'
          )}
          placeholder={mode === 'login' ? '••••••••' : 'At least 8 characters'}
          minLength={mode === 'register' ? 8 : undefined}
        />
      </div>

      {error && (
        <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-red-400 text-sm">
          {error}
          {needsConfirm && (
            <button
              type="button"
              onClick={resendConfirmation}
              disabled={resent}
              className="block mt-2 text-neon-cyan hover:underline disabled:opacity-50 disabled:no-underline"
            >
              {resent ? t('resendSent') : t('resendEmail')}
            </button>
          )}
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="btn-neon w-full mt-2"
      >
        {loading
          ? (mode === 'login' ? t('signingIn') : t('creating'))
          : (mode === 'login' ? t('signIn') : t('signUp'))
        }
      </button>

      <p className="text-center text-sm text-ink-muted">
        {mode === 'login' ? t('noAccount') : t('hasAccount')}{' '}
        <a
          href={mode === 'login' ? `/${locale}/auth/register` : `/${locale}/auth/login`}
          className="text-neon-cyan hover:underline font-medium"
        >
          {mode === 'login' ? t('signUp') : t('signIn')}
        </a>
      </p>

      {mode === 'register' && (
        <p className="text-center text-[0.7rem] text-ink-muted">
          {t('termsAgree')}{' '}
          <a href={`/${locale}/terms`} className="text-neon-cyan hover:underline">{t('termsLink')}</a>
          {' & '}
          <a href={`/${locale}/privacy`} className="text-neon-cyan hover:underline">{t('privacyLink')}</a>
        </p>
      )}
    </form>
  );
}
