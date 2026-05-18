'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { cn } from '@/lib/utils';

interface Props {
  threadId: string;
  parentId?: string;
  locale: string;
  isLocked?: boolean;
  onSuccess?: () => void;
  onCancel?: () => void;
  placeholder?: string;
}

const FIELD = cn(
  'w-full bg-bg-card border border-white/10 rounded-xl px-4 py-3 text-ink text-sm',
  'placeholder:text-ink-muted/40 focus:outline-none focus:border-neon-cyan/50',
  'focus:ring-1 focus:ring-neon-cyan/15 transition-colors resize-y leading-relaxed'
);

export default function ReplyEditor({ threadId, parentId, locale, isLocked, onSuccess, onCancel, placeholder }: Props) {
  const [body, setBody]       = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState<string | null>(null);
  const [authed, setAuthed]   = useState<boolean | null>(null);

  const label = (tr: string, es: string, de: string, en: string) =>
    locale === 'tr' ? tr : locale === 'es' ? es : locale === 'de' ? de : en;

  useEffect(() => {
    createClient().auth.getSession().then(({ data: { session } }) => setAuthed(!!session));
  }, []);

  if (isLocked) return (
    <div className="text-center text-sm text-ink-muted py-4">
      🔒 {label('Bu başlık kilitli.', 'Este hilo está bloqueado.', 'Dieser Thread ist gesperrt.', 'This thread is locked.')}
    </div>
  );

  // Still loading auth
  if (authed === null) return (
    <div className="h-24 glass rounded-xl border border-white/8 animate-pulse" />
  );

  // Not logged in — simple prompt
  if (!authed) return (
    <div className="glass rounded-xl border border-neon-cyan/15 p-5 flex flex-col sm:flex-row items-center gap-4">
      <p className="text-sm text-ink-muted flex-1">
        {label(
          'Yanıt yazmak için giriş yap veya üye ol — ücretsiz!',
          'Inicia sesión o regístrate para responder — ¡gratis!',
          'Anmelden oder registrieren zum Antworten — kostenlos!',
          'Sign in or create a free account to join the discussion.'
        )}
      </p>
      <div className="flex gap-2 shrink-0">
        <a href={`/${locale}/auth/login`} className="btn-ghost text-sm px-4 py-2">
          {label('Giriş Yap', 'Iniciar sesión', 'Anmelden', 'Sign In')}
        </a>
        <a href={`/${locale}/auth/register`} className="btn-neon text-sm px-4 py-2">
          {label('Üye Ol', 'Registrarse', 'Registrieren', 'Join Free')}
        </a>
      </div>
    </div>
  );

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim() || loading) return;
    setLoading(true);
    setError(null);

    const sb = createClient();
    const { data: { user } } = await sb.auth.getUser();
    if (!user) { window.location.href = `/${locale}/auth/login`; return; }

    const html = body.trim()
      .split(/\n\n+/)
      .map(p => `<p>${p.replace(/\n/g, '<br>').trim()}</p>`)
      .join('\n');

    const { error: err } = await sb.from('forum_replies').insert({
      thread_id: threadId,
      author_id: user.id,
      parent_id: parentId ?? null,
      body_html: html,
    });

    if (err) {
      setError(label('Gönderilemedi. Tekrar dene.', 'Error al publicar.', 'Fehler.', 'Failed to post. Try again.'));
      setLoading(false);
      return;
    }

    setBody('');
    setLoading(false);
    onSuccess?.();
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <textarea
        value={body}
        onChange={e => setBody(e.target.value)}
        placeholder={placeholder ?? label(
          'Yanıtını buraya yaz...',
          'Escribe tu respuesta aquí...',
          'Deine Antwort hier...',
          'Write your reply here...'
        )}
        rows={4}
        maxLength={10000}
        disabled={loading}
        className={cn(FIELD, 'min-h-[100px]')}
      />

      {error && (
        <p className="text-red-400 text-xs">{error}</p>
      )}

      <div className="flex items-center justify-between gap-3">
        <span className={cn('text-[0.65rem] tabular-nums', body.length > 9000 ? 'text-red-400' : 'text-ink-muted')}>
          {body.length}/10000
        </span>
        <div className="flex gap-2">
          {onCancel && (
            <button type="button" onClick={onCancel} className="text-sm text-ink-muted hover:text-neon-cyan transition-colors px-3 py-1.5">
              {label('İptal', 'Cancelar', 'Abbrechen', 'Cancel')}
            </button>
          )}
          <button
            type="submit"
            disabled={loading || !body.trim()}
            className="btn-neon text-sm px-5 py-2"
          >
            {loading
              ? <span className="flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded-full border-2 border-bg/30 border-t-bg animate-spin" />
                  {label('Gönderiliyor', 'Publicando', 'Senden', 'Posting')}
                </span>
              : label('Yanıtla', 'Responder', 'Antworten', 'Reply')}
          </button>
        </div>
      </div>
    </form>
  );
}
