'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { cn } from '@/lib/utils';
import { forumPath } from '@/lib/paths';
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
  const [title, setTitle]       = useState('');
  const [body, setBody]         = useState('');
  const [categoryId, setCat]    = useState(
    categories.find(c => c.slug === defaultCategory)?.id ?? categories[0]?.id ?? ''
  );
  const [imageUrl, setImageUrl] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState<string | null>(null);
  const [authed, setAuthed]     = useState<boolean | null>(null);

  const fp = forumPath(locale);

  useEffect(() => {
    createClient().auth.getSession().then(({ data: { session } }) => setAuthed(!!session));
  }, []);

  const label = (tr: string, es: string, de: string, en: string) =>
    locale === 'tr' ? tr : locale === 'es' ? es : locale === 'de' ? de : en;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    setLoading(true);
    setError(null);

    const sb = createClient();
    const { data: { user } } = await sb.auth.getUser();
    if (!user) {
      window.location.href = `/${locale}/auth/login?redirectTo=/${locale}/${fp}/create`;
      return;
    }

    // Build HTML — prepend image if provided, append source link if provided
    const paragraphs = body.trim()
      .split(/\n\n+/)
      .map(p => `<p>${p.replace(/\n/g, '<br>').trim()}</p>`)
      .join('\n');

    const imageHtml = imageUrl.trim()
      ? `<figure class="thread-cover"><img src="${imageUrl.trim()}" alt="${title.trim()}" loading="lazy" /></figure>\n`
      : '';

    const sourceHtml = sourceUrl.trim()
      ? `\n<p class="thread-source"><strong>${label('Kaynak:', 'Fuente:', 'Quelle:', 'Source:')}</strong> <a href="${sourceUrl.trim()}" target="_blank" rel="noopener noreferrer" data-external="true">${sourceUrl.trim()}</a></p>`
      : '';

    const html = imageHtml + paragraphs + sourceHtml;

    const { data, error: err } = await sb
      .from('forum_threads')
      .insert({
        category_id: categoryId,
        author_id: user.id,
        locale,
        title: title.trim(),
        body_html: html,
        tags: [],
        status: 'published',
      })
      .select('id')
      .single();

    if (err || !data) {
      setError(err?.message?.includes('row-level')
        ? label('İzin reddedildi. Giriş yaptığından emin ol.', 'Permiso denegado.', 'Berechtigung verweigert.', 'Permission denied. Make sure you are signed in.')
        : label('Gönderilemedi. Tekrar dene.', 'Error al publicar.', 'Fehler beim Posten.', 'Failed to post. Try again.')
      );
      setLoading(false);
      return;
    }

    const { data: cat } = await sb.from('forum_categories').select('slug').eq('id', categoryId).single();
    const slug = (cat as { slug: string } | null)?.slug ?? 'general';
    window.location.href = `/${locale}/${fp}/${slug}/${(data as { id: string }).id}`;
  }

  /* ── not-authed gate ─────────────────────────────────────────────── */
  if (authed === false) return (
    <div className="glass rounded-2xl border border-neon-cyan/20 p-10 text-center">
      <div className="text-4xl mb-3">🔒</div>
      <h2 className="font-display text-2xl text-neon-yellow mb-2">
        {label('Giriş Gerekiyor', 'Inicia sesión', 'Anmeldung erforderlich', 'Sign in to Post')}
      </h2>
      <p className="text-ink-muted mb-6 text-sm">
        {label('Başlık açmak için hesabın olması gerekiyor.', 'Necesitas una cuenta para publicar.', 'Du brauchst ein Konto zum Posten.', 'You need an account to create threads.')}
      </p>
      <div className="flex gap-3 justify-center">
        <a href={`/${locale}/auth/login?redirectTo=/${locale}/${fp}/create`} className="btn-ghost px-5 py-2.5 text-sm">
          {label('Giriş Yap', 'Iniciar sesión', 'Anmelden', 'Sign In')}
        </a>
        <a href={`/${locale}/auth/register`} className="btn-neon px-5 py-2.5 text-sm">
          {label('Üye Ol', 'Registrarse', 'Registrieren', 'Create Account')}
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
          {label('Kategori', 'Categoría', 'Kategorie', 'Category')}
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
          {label('Başlık *', 'Título *', 'Titel *', 'Title *')}
        </label>
        <input
          type="text"
          value={title}
          onChange={e => setTitle(e.target.value)}
          maxLength={200}
          required
          placeholder={label('Ne hakkında konuşmak istiyorsun?', '¿De qué quieres hablar?', 'Worüber möchtest du sprechen?', "What's on your mind?")}
          className={FIELD}
        />
        <p className="text-[0.65rem] text-ink-muted mt-1 text-right tabular-nums">{title.length}/200</p>
      </div>

      {/* Body */}
      <div>
        <label className="block text-xs font-mono uppercase tracking-widest text-ink-muted mb-1.5">
          {label('İçerik *', 'Contenido *', 'Inhalt *', 'Content *')}
        </label>
        <textarea
          value={body}
          onChange={e => setBody(e.target.value)}
          required
          rows={8}
          maxLength={20000}
          placeholder={label(
            'Düşüncelerini paylaş. Boş satırla yeni paragraf açılır.',
            'Comparte tus ideas. Una línea en blanco crea un nuevo párrafo.',
            'Teile deine Gedanken. Leerzeile = neuer Absatz.',
            'Share your thoughts. A blank line starts a new paragraph.'
          )}
          className={cn(FIELD, 'resize-y min-h-[180px] leading-relaxed')}
        />
        <p className="text-[0.65rem] text-ink-muted mt-1 text-right tabular-nums">{body.length}/20000</p>
      </div>

      {/* Image URL */}
      <div>
        <label className="block text-xs font-mono uppercase tracking-widest text-ink-muted mb-1.5">
          {label('Görsel URL (isteğe bağlı)', 'URL de imagen (opcional)', 'Bild-URL (optional)', 'Image URL (optional)')}
        </label>
        <input
          type="url"
          value={imageUrl}
          onChange={e => setImageUrl(e.target.value)}
          placeholder="https://..."
          className={FIELD}
        />
        {imageUrl && (
          <div className="mt-2 rounded-xl overflow-hidden border border-white/8 max-h-48">
            <img src={imageUrl} alt="Önizleme" className="w-full h-full object-cover max-h-48" onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
          </div>
        )}
      </div>

      {/* Source URL */}
      <div>
        <label className="block text-xs font-mono uppercase tracking-widest text-ink-muted mb-1.5">
          {label('Kaynak Bağlantısı (isteğe bağlı)', 'Enlace de fuente (opcional)', 'Quellen-Link (optional)', 'Source Link (optional)')}
        </label>
        <input
          type="url"
          value={sourceUrl}
          onChange={e => setSourceUrl(e.target.value)}
          placeholder="https://..."
          className={FIELD}
        />
        <p className="text-[0.6rem] text-ink-muted mt-1">
          {label('Dış bağlantılar için kullanıcılar uyarılacak.', 'Los usuarios serán avisados antes de salir del sitio.', 'Nutzer werden vor dem Verlassen der Seite gewarnt.', 'Users will be warned before leaving the site.')}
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
              {label('Gönderiliyor...', 'Publicando...', 'Wird gepostet...', 'Posting...')}
            </span>
          ) : label('Paylaş', 'Publicar', 'Posten', 'Post Thread')}
        </button>
        <a href={`/${locale}/${fp}`} className="btn-ghost text-sm px-5 py-2.5">
          {label('Vazgeç', 'Cancelar', 'Abbrechen', 'Cancel')}
        </a>
      </div>
    </form>
  );
}
