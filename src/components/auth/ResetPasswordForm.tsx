'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { createClient } from '@/lib/supabase/client';
import { cn } from '@/lib/utils';
import { authPath } from '@/lib/paths';
import type { Locale } from '@/types';

const FIELD = cn(
  'w-full bg-bg-card border border-white/10 rounded-xl px-4 py-3 text-ink',
  'placeholder:text-ink-muted/50 focus:outline-none focus:border-neon-cyan/60',
  'focus:ring-1 focus:ring-neon-cyan/20 transition-colors',
);

export default function ResetPasswordForm({ locale }: { locale: Locale }) {
  const t = useTranslations('auth');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const sb = createClient();
    const { error: err } = await sb.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/${locale}/auth/update-password`,
    });

    // Deliberately show the same success state even on error: revealing that
    // an address isn't registered would leak which emails have accounts.
    if (err) console.error('[reset] ', err.message);
    setSent(true);
    setLoading(false);
  }

  if (sent) {
    return (
      <div className="text-center py-6">
        <div className="text-5xl mb-4" aria-hidden>📬</div>
        <p className="text-ink-muted text-sm leading-relaxed">{t('resetSent')}</p>
        <a href={`/${locale}/${authPath(locale, 'login')}`} className="btn-ghost text-sm mt-6 inline-block px-5 py-2">
          {t('signIn')}
        </a>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-xs font-mono uppercase tracking-widest text-ink-muted mb-1.5">
          {t('email')}
        </label>
        <input
          type="email"
          value={email}
          onChange={e => setEmail(e.target.value)}
          required
          className={FIELD}
          placeholder="you@example.com"
        />
      </div>

      {error && (
        <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-red-400 text-sm">
          {error}
        </div>
      )}

      <button type="submit" disabled={loading} className="btn-neon w-full mt-2">
        {loading ? '...' : t('resetPassword')}
      </button>

      <p className="text-center text-sm text-ink-muted">
        <a href={`/${locale}/${authPath(locale, 'login')}`} className="text-neon-cyan hover:underline font-medium">
          {t('signIn')}
        </a>
      </p>
    </form>
  );
}
