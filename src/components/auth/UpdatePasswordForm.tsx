'use client';

import { useState, useEffect } from 'react';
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

export default function UpdatePasswordForm({ locale }: { locale: Locale }) {
  const t = useTranslations('auth');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // null = still checking. /[locale]/auth/callback redeems the recovery token
  // and writes the session cookies before redirecting here, so the browser
  // client reads an established session straight out of those cookies. The
  // listener stays as a safety net for a session that settles a tick late.
  const [ready, setReady] = useState<boolean | null>(null);

  useEffect(() => {
    const sb = createClient();
    sb.auth.getSession().then(({ data: { session } }) => setReady(!!session));
    const { data: sub } = sb.auth.onAuthStateChange((_event, session) => {
      if (session) setReady(true);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) {
      setError(t('passwordTooShort'));
      return;
    }
    setLoading(true);
    setError(null);

    const sb = createClient();
    const { error: err } = await sb.auth.updateUser({ password });
    if (err) {
      setError(err.message);
      setLoading(false);
      return;
    }
    window.location.href = `/${locale}`;
  }

  if (ready === null) {
    return <div className="h-32 rounded-xl bg-white/5 animate-pulse" />;
  }

  if (!ready) {
    return (
      <div className="text-center py-4">
        <div className="text-4xl mb-3" aria-hidden>⏳</div>
        <p className="text-ink-muted text-sm mb-6">{t('resetSent')}</p>
        <a href={`/${locale}/auth/reset`} className="btn-neon text-sm px-5 py-2 inline-block">
          {t('resetPassword')}
        </a>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-xs font-mono uppercase tracking-widest text-ink-muted mb-1.5">
          {t('password')}
        </label>
        <input
          type="password"
          value={password}
          onChange={e => setPassword(e.target.value)}
          required
          minLength={8}
          className={FIELD}
          placeholder="••••••••"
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
