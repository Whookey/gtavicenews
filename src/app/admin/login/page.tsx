'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter, useSearchParams } from 'next/navigation';

export default function AdminLoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();
  const searchParams = useSearchParams();

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');

    const sb = createClient();
    const { error: authError } = await sb.auth.signInWithPassword({ email, password });

    if (authError) {
      setError(authError.message);
      setLoading(false);
      return;
    }

    const redirectTo = searchParams.get('redirectTo') ?? '/admin';
    router.push(redirectTo);
    router.refresh();
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-bg-deep">
      <div className="absolute inset-0 grid-bg opacity-10 pointer-events-none" />

      <div className="relative w-full max-w-sm mx-4">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-3 mb-2">
            <span className="w-10 h-10 rounded-xl bg-vice-gradient border border-neon-cyan/30 flex items-center justify-center font-display text-neon-yellow text-lg">V</span>
            <span>
              <span className="block font-display text-xl tracking-widest text-ink">GTAVICE</span>
              <span className="block font-mono text-[0.6rem] text-neon-cyan tracking-widest">ADMIN</span>
            </span>
          </div>
          <p className="font-mono text-xs text-ink-dim tracking-widest uppercase">Control Panel</p>
        </div>

        {/* Login form */}
        <form onSubmit={handleLogin} className="glass rounded-2xl border border-white/8 p-8 space-y-5">
          <div>
            <label className="block font-mono text-xs text-ink-dim tracking-widest uppercase mb-2">
              E-posta
            </label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              className="w-full bg-bg border border-white/10 rounded-xl px-4 py-3 text-ink font-sans text-sm focus:outline-none focus:border-neon-cyan/50 focus:ring-1 focus:ring-neon-cyan/30 transition-all"
              placeholder="admin@example.com"
            />
          </div>

          <div>
            <label className="block font-mono text-xs text-ink-dim tracking-widest uppercase mb-2">
              Şifre
            </label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
              className="w-full bg-bg border border-white/10 rounded-xl px-4 py-3 text-ink font-sans text-sm focus:outline-none focus:border-neon-cyan/50 focus:ring-1 focus:ring-neon-cyan/30 transition-all"
              placeholder="••••••••"
            />
          </div>

          {error && (
            <div className="text-red-400 text-xs font-mono bg-red-500/10 border border-red-500/20 rounded-lg px-4 py-3">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full btn-neon justify-center disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Giriş yapılıyor...' : 'Giriş Yap'}
          </button>
        </form>

        <p className="text-center font-mono text-xs text-ink-dim mt-6">
          GTAViceNews Admin Panel
        </p>
      </div>
    </div>
  );
}
