'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { cn } from '@/lib/utils';
import type { Locale } from '@/types';

interface Props { locale: Locale }

export default function CreateTheoryForm({ locale }: Props) {
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [body, setBody] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const theoriesBase = locale === 'tr' ? 'teoriler' : locale === 'es' ? 'teorias' : locale === 'de' ? 'theorien' : 'theories';

  const label = (tr: string, es: string, de: string, en: string) =>
    locale === 'tr' ? tr : locale === 'es' ? es : locale === 'de' ? de : en;

  function addTag() {
    const cleaned = tagInput.trim().toLowerCase().replace(/[^a-z0-9-_]/g, '');
    if (cleaned && !tags.includes(cleaned) && tags.length < 5) {
      setTags(t => [...t, cleaned]);
      setTagInput('');
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !summary.trim() || !body.trim()) return;
    setLoading(true);
    setError(null);

    const sb = createClient();
    const { data: { user } } = await sb.auth.getUser();
    if (!user) { window.location.href = `/${locale}/auth/login`; return; }

    const bodyHtml = body.split('\n\n').map(p => `<p>${p.replace(/\n/g, '<br>')}</p>`).join('');
    const sourceHtml = sourceUrl.trim()
      ? `\n<p class="theory-source"><strong>${label('Kaynak:', 'Fuente:', 'Quelle:', 'Source:')}</strong> <a href="${sourceUrl.trim()}" target="_blank" rel="noopener noreferrer" data-external="true">${sourceUrl.trim()}</a></p>`
      : '';

    const { data, error: err } = await sb
      .from('theories')
      .insert({
        author_id: user.id,
        locale,
        title: title.trim(),
        summary: summary.trim(),
        body_html: bodyHtml + sourceHtml,
        cover_url: coverUrl.trim() || null,
        tags,
      })
      .select('id')
      .single();

    if (err || !data) {
      setError(label('Teori gönderilemedi. Lütfen tekrar dene.', 'No se pudo enviar la teoría. Inténtalo de nuevo.', 'Theorie konnte nicht eingereicht werden. Versuche es erneut.', 'Failed to create theory. Please try again.'));
      setLoading(false);
      return;
    }

    window.location.href = `/${locale}/${theoriesBase}/${(data as { id: string }).id}`;
  }

  const inputClass = cn(
    'w-full bg-bg-card border border-white/10 rounded-xl px-4 py-3 text-ink',
    'placeholder:text-ink-muted/50 focus:outline-none focus:border-neon-cyan/60',
    'focus:ring-1 focus:ring-neon-cyan/20 transition-colors'
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-5">

      {/* Title */}
      <div>
        <label className="block text-xs font-mono uppercase tracking-widest text-ink-muted mb-1.5">
          {label('Teori Başlığı *', 'Título *', 'Titel *', 'Title *')}
        </label>
        <input
          type="text"
          value={title}
          onChange={e => setTitle(e.target.value)}
          maxLength={200}
          required
          placeholder={label('İlgi çekici bir teori başlığı...', 'Un título de teoría convincente...', 'Ein überzeugender Theorietitel...', 'Your compelling theory title...')}
          className={inputClass}
        />
        <p className="text-xs text-ink-muted mt-1 text-right tabular-nums">{title.length}/200</p>
      </div>

      {/* Summary */}
      <div>
        <label className="block text-xs font-mono uppercase tracking-widest text-ink-muted mb-1.5">
          {label('Kısa Özet *', 'Resumen *', 'Zusammenfassung *', 'Summary *')}
        </label>
        <textarea
          value={summary}
          onChange={e => setSummary(e.target.value)}
          rows={3}
          maxLength={500}
          required
          placeholder={label('Teorinin kısa özeti (maks 500 karakter)...', 'Un TL;DR de tu teoría (máx 500 caracteres)...', 'Kurze Zusammenfassung (max. 500 Zeichen)...', 'A brief TL;DR of your theory (max 500 chars)...')}
          className={cn(inputClass, 'resize-none')}
        />
        <p className="text-xs text-ink-muted mt-1 text-right tabular-nums">{summary.length}/500</p>
      </div>

      {/* Cover Image */}
      <div>
        <label className="block text-xs font-mono uppercase tracking-widest text-ink-muted mb-1.5">
          {label('Kapak Görseli URL (isteğe bağlı)', 'URL de imagen (opcional)', 'Titelbild-URL (optional)', 'Cover Image URL (optional)')}
        </label>
        <input
          type="url"
          value={coverUrl}
          onChange={e => setCoverUrl(e.target.value)}
          placeholder="https://..."
          className={inputClass}
        />
        {coverUrl && (
          <div className="mt-2 rounded-xl overflow-hidden border border-white/8 max-h-48">
            <img src={coverUrl} alt="Önizleme" className="w-full h-full object-cover max-h-48" onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
          </div>
        )}
      </div>

      {/* Full Theory */}
      <div>
        <label className="block text-xs font-mono uppercase tracking-widest text-ink-muted mb-1.5">
          {label('Teori Detayı *', 'Teoría completa *', 'Vollständige Theorie *', 'Full Theory *')}
        </label>
        <textarea
          value={body}
          onChange={e => setBody(e.target.value)}
          required
          rows={14}
          maxLength={50000}
          placeholder={label(
            'Teorini burada detaylıca anlat. Kanıtlar, fragman referansları, Rockstar ipuçları ve analizlerini ekle...',
            'Escribe tu teoría completa aquí. Incluye evidencia, referencias del tráiler, pistas de Rockstar...',
            'Schreibe deine vollständige Theorie. Füge Beweise, Trailer-Referenzen, Rockstar-Hinweise hinzu...',
            'Write your full theory here. Include evidence, trailer references, Rockstar hints, and your analysis...'
          )}
          className={cn(inputClass, 'resize-y min-h-[300px]')}
        />
        <p className="text-xs text-ink-muted mt-1 text-right tabular-nums">{body.length}/50000</p>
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
          className={inputClass}
        />
        <p className="text-[0.6rem] text-ink-muted mt-1">
          {label('Dış bağlantılar için kullanıcılar uyarılacak.', 'Los usuarios serán avisados antes de salir del sitio.', 'Nutzer werden vor dem Verlassen der Seite gewarnt.', 'Users will be warned before leaving the site.')}
        </p>
      </div>

      {/* Tags */}
      <div>
        <label className="block text-xs font-mono uppercase tracking-widest text-ink-muted mb-1.5">
          {label('Etiketler', 'Etiquetas', 'Tags', 'Tags')}
        </label>
        <div className="flex flex-wrap gap-1.5 mb-2">
          {tags.map(tag => (
            <span key={tag} className="flex items-center gap-1 rounded-full bg-neon-yellow/10 border border-neon-yellow/30 text-neon-yellow px-3 py-1 text-xs">
              #{tag}
              <button type="button" onClick={() => setTags(t => t.filter(x => x !== tag))}>×</button>
            </span>
          ))}
        </div>
        {tags.length < 5 && (
          <div className="flex gap-2">
            <input
              type="text"
              value={tagInput}
              onChange={e => setTagInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addTag(); } }}
              maxLength={30}
              placeholder={label('Etiket ekle...', 'Añadir etiqueta...', 'Tag hinzufügen...', 'Add tag...')}
              className={cn(inputClass, 'flex-1 py-2.5')}
            />
            <button type="button" onClick={addTag} className="btn-ghost text-sm px-4 py-2">
              {label('Ekle', 'Añadir', 'Hinzufügen', 'Add')}
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-red-400 text-sm">{error}</div>
      )}

      <div className="flex gap-3 pt-2">
        <button
          type="submit"
          disabled={loading || !title.trim() || !summary.trim() || !body.trim()}
          className="btn-neon flex-1"
        >
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <span className="w-4 h-4 rounded-full border-2 border-bg/30 border-t-bg animate-spin" />
              {label('Gönderiliyor...', 'Enviando...', 'Wird eingereicht...', 'Submitting...')}
            </span>
          ) : `🔍 ${label('Teori Gönder', 'Enviar Teoría', 'Theorie einreichen', 'Submit Theory')}`}
        </button>
        <a href={`/${locale}/${theoriesBase}`} className="btn-ghost px-6 py-3">
          {label('Vazgeç', 'Cancelar', 'Abbrechen', 'Cancel')}
        </a>
      </div>
    </form>
  );
}
