'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { cn } from '@/lib/utils';
import ImageUploader from '@/components/ui/ImageUploader';
import type { ForumCategory, Locale } from '@/types';

interface Props {
  categories: ForumCategory[];
  locale: Locale;
  defaultCategory?: string;
}

const FIELD = cn(
  'w-full bg-bg-card border border-white/10 rounded-xl px-4 py-3 text-ink text-sm',
  'placeholder:text-ink-muted/40 focus:outline-none focus:border-neon-cyan/50',
  'focus:ring-1 focus:ring-neon-cyan/15 transition-colors'
);

export default function CreateThreadForm({ categories, locale, defaultCategory }: Props) {
  const [title, setTitle]         = useState('');
  const [body, setBody]           = useState('');
  const [categoryId, setCat]      = useState(
    categories.find(c => c.slug === defaultCategory)?.id ?? categories[0]?.id ?? ''
  );
  const [imageUrl, setImageUrl]   = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState<string | null>(null);
  const [authed, setAuthed]       = useState<boolean | null>(null);

  useEffect(() => {
    createClient().auth.getSession().then(({ data: { session } }) => setAuthed(!!session));
  }, []);

  function L(tr: string, es: string, de: string, en: string) {
    return locale === 'tr' ? tr : locale === 'es' ? es : locale === 'de' ? de : en;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    setLoading(true);
    setError(null);

    // Build HTML body
    const paragraphs = body.trim()
      .split(/\n\n+/)
      .map(p => `<p>${p.replace(/\n/g, '<br>').trim()}</p>`)
      .join('\n');

    const imageHtml = imageUrl.trim()
      ? `<figure class="thread-cover"><img src="${imageUrl.trim()}" alt="${title.trim()}" loading="lazy" /></figure>\n`
      : '';

    const sourceHtml = sourceUrl.trim()
      ? `\n<p class="thread-source"><strong>${L('Kaynak:', 'Fuente:', 'Quelle:', 'Source:')}</strong> <a href="${sourceUrl.trim()}" target="_blank" rel="noopener noreferrer" data-external="true">${sourceUrl.trim()}</a></p>`
      : '';

    const bodyHtml = imageHtml + paragraphs + sourceHtml;

    try {
      const res = await fetch('/api/forum/threads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ categoryId, locale, title: title.trim(), bodyHtml, tags: [] }),
      });

      const data = await res.json();

      if (!res.ok) {
        // 401 → redirect to login
        if (res.status === 401) {
          window.location.href = `/${locale}/auth/login?redirectTo=/${locale}/forum/create`;
          return;
        }
        setError(data.error ?? L('Gönderilemedi. Tekrar dene.', 'Error al publicar.', 'Fehler beim Posten.', 'Failed to post. Try again.'));
        return;
      }

      const { threadId, categorySlug } = data as { threadId: string; categorySlug: string };

      // Always use internal /forum/ path — works for all locales
      window.location.href = `/${locale}/forum/${categorySlug}/${threadId}`;

    } catch {
      setError(L('Bağlantı hatası. Tekrar dene.', 'Error de conexión.', 'Verbindungsfehler.', 'Connection error. Try again.'));
    } finally {
      setLoading(false);
    }
  }

  /* ── not-authed gate ─────────────────────────────────────────────── */
  if (authed === false) return (
    <div className="glass rounded-2xl border border-neon-cyan/20 p-10 text-center">
      <div className="text-4xl mb-3">🔒</div>
      <h2 className="font-display text-2xl text-neon-yellow mb-2">
        {L('Giriş Gerekiyor', 'Inicia sesión', 'Anmeldung erforderlich', 'Sign in to Post')}
      </h2>
      <p className="text-ink-muted mb-6 text-sm">
        {L('Başlık açmak için hesabın olması gerekiyor.', 'Necesitas una cuenta para publicar.', 'Du brauchst ein Konto zum Posten.', 'You need an account to create threads.')}
      </p>
      <div className="flex gap-3 justify-center">
        <a href={`/${locale}/auth/login?redirectTo=/${locale}/forum/create`} className="btn-ghost px-5 py-2.5 text-sm">
          {L('Giriş Yap', 'Iniciar sesión', 'Anmelden', 'Sign In')}
        </a>
        <a href={`/${locale}/auth/register`} className="btn-neon px-5 py-2.5 text-sm">
          {L('Üye Ol', 'Registrarse', 'Registrieren', 'Create Account')}
        </a>
      </div>
    </div>
  );

  if (authed === null) return (
    <div className="space-y-4 animate-pulse">
      {[1, 2, 3].map(i => <div key={i} className="h-12 glass rounded-xl border border-white/8" />)}
    </div>
  );

  return (
    <form onSubmit={submit} className="space-y-4">

      {/* Category */}
      <div>
        <label className="block text-xs font-mono uppercase tracking-widest text-ink-muted mb-1.5">
          {L('Kategori', 'Categoría', 'Kategorie', 'Category')}
        </label>
        <select value={categoryId} onChange={e => setCat(e.target.value)} required className={FIELD}>
          {categories.map(cat => (
            <option key={cat.id} value={cat.id} style={{ background: '#0f1b24' }}>
              {cat.icon} {(cat[`name_${locale}` as keyof typeof cat] as string) ?? cat.name_en}
            </option>
          ))}
        </select>
      </div>

      {/* Title */}
      <div>
        <label className="block text-xs font-mono uppercase tracking-widest text-ink-muted mb-1.5">
          {L('Başlık *', 'Título *', 'Titel *', 'Title *')}
        </label>
        <input
          type="text"
          value={title}
          onChange={e => setTitle(e.target.value)}
          maxLength={200}
          required
          placeholder={L('Ne hakkında konuşmak istiyorsun?', '¿De qué quieres hablar?', 'Worüber möchtest du sprechen?', "What's on your mind?")}
          className={FIELD}
        />
        <p className="text-[0.65rem] text-ink-muted mt-1 text-right tabular-nums">{title.length}/200</p>
      </div>

      {/* Body */}
      <div>
        <label className="block text-xs font-mono uppercase tracking-widest text-ink-muted mb-1.5">
          {L('İçerik *', 'Contenido *', 'Inhalt *', 'Content *')}
        </label>
        <textarea
          value={body}
          onChange={e => setBody(e.target.value)}
          required
          rows={8}
          maxLength={20000}
          placeholder={L(
            'Düşüncelerini paylaş. Boş satırla yeni paragraf açılır.',
            'Comparte tus ideas. Una línea en blanco crea un nuevo párrafo.',
            'Teile deine Gedanken. Leerzeile = neuer Absatz.',
            'Share your thoughts. A blank line starts a new paragraph.'
          )}
          className={cn(FIELD, 'resize-y min-h-[180px] leading-relaxed')}
        />
        <p className="text-[0.65rem] text-ink-muted mt-1 text-right tabular-nums">{body.length}/20000</p>
      </div>

      {/* Image */}
      <div>
        <label className="block text-xs font-mono uppercase tracking-widest text-ink-muted mb-1.5">
          {L('Görsel (isteğe bağlı)', 'Imagen (opcional)', 'Bild (optional)', 'Image (optional)')}
        </label>
        <ImageUploader value={imageUrl} onChange={setImageUrl} locale={locale} bucket="posts" />
      </div>

      {/* Source URL */}
      <div>
        <label className="block text-xs font-mono uppercase tracking-widest text-ink-muted mb-1.5">
          {L('Kaynak Bağlantısı (isteğe bağlı)', 'Enlace de fuente (opcional)', 'Quellen-Link (optional)', 'Source Link (optional)')}
        </label>
        <input
          type="url"
          value={sourceUrl}
          onChange={e => setSourceUrl(e.target.value)}
          placeholder="https://..."
          className={FIELD}
        />
        <p className="text-[0.6rem] text-ink-muted mt-1">
          {L('Dış bağlantılar için kullanıcılar uyarılacak.', 'Los usuarios serán avisados antes de salir.', 'Nutzer werden vor dem Verlassen gewarnt.', 'Users will be warned before leaving the site.')}
        </p>
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-red-400 text-sm">
          {error}
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-3 pt-1">
        <button
          type="submit"
          disabled={loading || !title.trim() || !body.trim()}
          className="btn-neon flex-1 text-sm"
        >
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <span className="w-4 h-4 rounded-full border-2 border-bg/30 border-t-bg animate-spin" />
              {L('Gönderiliyor...', 'Publicando...', 'Wird gepostet...', 'Posting...')}
            </span>
          ) : L('Paylaş', 'Publicar', 'Posten', 'Post Thread')}
        </button>
        <a href={`/${locale}/forum`} className="btn-ghost text-sm px-5 py-2.5">
          {L('Vazgeç', 'Cancelar', 'Abbrechen', 'Cancel')}
        </a>
      </div>
    </form>
  );
}
