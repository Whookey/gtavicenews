'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';
import ImageUploader from '@/components/ui/ImageUploader';
import type { Locale } from '@/types';

interface Props { locale: Locale }

export default function CreateTheoryForm({ locale }: Props) {
  const [title, setTitle]         = useState('');
  const [summary, setSummary]     = useState('');
  const [body, setBody]           = useState('');
  const [coverUrl, setCoverUrl]   = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [tagInput, setTagInput]   = useState('');
  const [tags, setTags]           = useState<string[]>([]);
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState<string | null>(null);

  function L(tr: string, es: string, de: string, en: string) {
    return locale === 'tr' ? tr : locale === 'es' ? es : locale === 'de' ? de : en;
  }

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

    // Build HTML body
    const bodyHtml = body.split('\n\n')
      .map(p => `<p>${p.replace(/\n/g, '<br>')}</p>`)
      .join('');

    const sourceHtml = sourceUrl.trim()
      ? `\n<p class="theory-source"><strong>${L('Kaynak:', 'Fuente:', 'Quelle:', 'Source:')}</strong> <a href="${sourceUrl.trim()}" target="_blank" rel="noopener noreferrer" data-external="true">${sourceUrl.trim()}</a></p>`
      : '';

    try {
      const res = await fetch('/api/theories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          locale,
          title: title.trim(),
          summary: summary.trim(),
          bodyHtml: bodyHtml + sourceHtml,
          coverUrl: coverUrl.trim() || null,
          tags,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (res.status === 401) {
          window.location.href = `/${locale}/auth/login`;
          return;
        }
        setError(data.error ?? L('Teori gönderilemedi. Tekrar dene.', 'Error al enviar. Inténtalo de nuevo.', 'Fehler beim Einreichen.', 'Failed to submit. Try again.'));
        return;
      }

      const { theoryId } = data as { theoryId: string };

      // Always use internal /theories/ path — works for all locales
      window.location.href = `/${locale}/theories/${theoryId}`;

    } catch {
      setError(L('Bağlantı hatası. Tekrar dene.', 'Error de conexión.', 'Verbindungsfehler.', 'Connection error. Try again.'));
    } finally {
      setLoading(false);
    }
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
          {L('Teori Başlığı *', 'Título *', 'Titel *', 'Title *')}
        </label>
        <input
          type="text"
          value={title}
          onChange={e => setTitle(e.target.value)}
          maxLength={200}
          required
          placeholder={L('İlgi çekici bir teori başlığı...', 'Un título convincente...', 'Ein überzeugender Titel...', 'Your compelling theory title...')}
          className={inputClass}
        />
        <p className="text-xs text-ink-muted mt-1 text-right tabular-nums">{title.length}/200</p>
      </div>

      {/* Summary */}
      <div>
        <label className="block text-xs font-mono uppercase tracking-widest text-ink-muted mb-1.5">
          {L('Kısa Özet *', 'Resumen *', 'Zusammenfassung *', 'Summary *')}
        </label>
        <textarea
          value={summary}
          onChange={e => setSummary(e.target.value)}
          rows={3}
          maxLength={500}
          required
          placeholder={L('Teorinin kısa özeti (maks 500 karakter)...', 'Un TL;DR (máx 500 caracteres)...', 'Kurze Zusammenfassung (max. 500 Zeichen)...', 'A brief TL;DR (max 500 chars)...')}
          className={cn(inputClass, 'resize-none')}
        />
        <p className="text-xs text-ink-muted mt-1 text-right tabular-nums">{summary.length}/500</p>
      </div>

      {/* Cover Image */}
      <div>
        <label className="block text-xs font-mono uppercase tracking-widest text-ink-muted mb-1.5">
          {L('Kapak Görseli (isteğe bağlı)', 'Imagen de portada (opcional)', 'Titelbild (optional)', 'Cover Image (optional)')}
        </label>
        <ImageUploader value={coverUrl} onChange={setCoverUrl} locale={locale} bucket="posts" />
      </div>

      {/* Full Theory */}
      <div>
        <label className="block text-xs font-mono uppercase tracking-widest text-ink-muted mb-1.5">
          {L('Teori Detayı *', 'Teoría completa *', 'Vollständige Theorie *', 'Full Theory *')}
        </label>
        <textarea
          value={body}
          onChange={e => setBody(e.target.value)}
          required
          rows={14}
          maxLength={50000}
          placeholder={L(
            'Teorini burada detaylıca anlat. Kanıtlar, fragman referansları, Rockstar ipuçları...',
            'Escribe tu teoría completa. Incluye evidencia, referencias del tráiler...',
            'Schreibe deine vollständige Theorie. Füge Beweise, Trailer-Referenzen hinzu...',
            'Write your full theory. Include evidence, trailer references, Rockstar hints...'
          )}
          className={cn(inputClass, 'resize-y min-h-[300px]')}
        />
        <p className="text-xs text-ink-muted mt-1 text-right tabular-nums">{body.length}/50000</p>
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
          className={inputClass}
        />
      </div>

      {/* Tags */}
      <div>
        <label className="block text-xs font-mono uppercase tracking-widest text-ink-muted mb-1.5">
          {L('Etiketler', 'Etiquetas', 'Tags', 'Tags')}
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
              placeholder={L('Etiket ekle...', 'Añadir etiqueta...', 'Tag hinzufügen...', 'Add tag...')}
              className={cn(inputClass, 'flex-1 py-2.5')}
            />
            <button type="button" onClick={addTag} className="btn-ghost text-sm px-4 py-2">
              {L('Ekle', 'Añadir', 'Hinzufügen', 'Add')}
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
              {L('Gönderiliyor...', 'Enviando...', 'Wird eingereicht...', 'Submitting...')}
            </span>
          ) : `🔍 ${L('Teori Gönder', 'Enviar Teoría', 'Theorie einreichen', 'Submit Theory')}`}
        </button>
        <a href={`/${locale}/theories`} className="btn-ghost px-6 py-3">
          {L('Vazgeç', 'Cancelar', 'Abbrechen', 'Cancel')}
        </a>
      </div>
    </form>
  );
}
