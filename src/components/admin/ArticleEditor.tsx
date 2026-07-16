'use client';

import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import Link from '@tiptap/extension-link';
import Youtube from '@tiptap/extension-youtube';
import Placeholder from '@tiptap/extension-placeholder';
import Underline from '@tiptap/extension-underline';
import TextAlign from '@tiptap/extension-text-align';
import { useState, useCallback } from 'react';
import { cn } from '@/lib/utils';
import type { TrustLabel } from '@/types';
import { TrustBadge } from '@/components/ui/TrustBadge';

export interface ArticleFormData {
  locale: string;
  slug: string;
  title: string;
  summary: string;
  body_html: string;
  category: string;
  tags: string[];
  trust_label: TrustLabel;
  cover_url: string;
  cover_alt: string;
  author_name: string;
  sources: { source_name: string; source_url: string; source_date: string }[];
  status: string;
}

interface ArticleEditorProps {
  initial?: Partial<ArticleFormData>;
  onSave: (data: ArticleFormData) => Promise<void>;
  onCancel?: () => void;
  saveLabel?: string;
}

const CATEGORIES = [
  'official_news', 'rumors', 'leaks', 'theories', 'gameplay_analysis',
  'characters', 'locations', 'vehicles', 'weapons', 'rockstar_history',
  'community', 'guides', 'easter_eggs', 'opinion',
];
const LOCALES = [
  { value: 'tr', label: '🇹🇷 Türkçe' },
  { value: 'es', label: '🇪🇸 Español' },
  { value: 'de', label: '🇩🇪 Deutsch' },
];
const TRUST_LABELS: TrustLabel[] = ['official', 'trusted_source', 'rumor', 'speculation'];

const labelClass = 'block font-mono text-xs text-ink-dim tracking-widest uppercase mb-1.5';
const inputClass = 'w-full bg-bg border border-white/10 rounded-xl px-4 py-2.5 text-ink font-sans text-sm focus:outline-none focus:border-neon-cyan/50 focus:ring-1 focus:ring-neon-cyan/30 transition-all';
const selectClass = inputClass;

export default function ArticleEditor({ initial, onSave, onCancel, saveLabel = 'Kaydet' }: ArticleEditorProps) {
  const [form, setForm] = useState<ArticleFormData>({
    locale: initial?.locale ?? 'tr',
    slug: initial?.slug ?? '',
    title: initial?.title ?? '',
    summary: initial?.summary ?? '',
    body_html: initial?.body_html ?? '',
    category: initial?.category ?? 'news',
    tags: initial?.tags ?? [],
    trust_label: initial?.trust_label ?? 'trusted_source',
    cover_url: initial?.cover_url ?? '',
    cover_alt: initial?.cover_alt ?? '',
    author_name: initial?.author_name ?? 'GTAViceNews',
    sources: initial?.sources ?? [{ source_name: '', source_url: '', source_date: '' }],
    status: initial?.status ?? 'published',
  });
  const [tagInput, setTagInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [embedUrl, setEmbedUrl] = useState('');
  const [findingImage, setFindingImage] = useState(false);
  const [findImageError, setFindImageError] = useState('');

  async function handleFindImage() {
    if (!form.title) { setFindImageError('Önce başlık gir'); return; }
    setFindingImage(true);
    setFindImageError('');
    try {
      const res = await fetch('/api/admin/find-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: form.title, category: form.category, tags: form.tags }),
      });
      if (!res.ok) { setFindImageError('Görsel bulunamadı'); return; }
      const { url, alt } = await res.json();
      setForm(f => ({ ...f, cover_url: url, cover_alt: alt }));
    } catch {
      setFindImageError('Hata oluştu');
    } finally {
      setFindingImage(false);
    }
  }

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3] } }),
      Underline,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Link.configure({ openOnClick: false, HTMLAttributes: { class: 'text-neon-cyan underline' } }),
      Image.configure({ HTMLAttributes: { class: 'rounded-xl max-w-full border border-white/10 my-4' } }),
      Youtube.configure({ width: 640, height: 360, HTMLAttributes: { class: 'rounded-xl overflow-hidden my-4' } }),
      Placeholder.configure({ placeholder: 'Makale içeriğini buraya yaz...' }),
    ],
    content: form.body_html,
    onUpdate: ({ editor }) => {
      setForm(f => ({ ...f, body_html: editor.getHTML() }));
    },
    editorProps: {
      attributes: { class: 'article-prose focus:outline-none min-h-[320px] px-1' },
    },
  });

  const set = (field: keyof ArticleFormData, value: unknown) =>
    setForm(f => ({ ...f, [field]: value }));

  function autoSlug(title: string) {
    return title.toLowerCase()
      .replace(/[^a-z0-9ğüşöçığüşöç\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .slice(0, 80);
  }

  const addTag = useCallback(() => {
    const tag = tagInput.trim().toLowerCase().replace(/\s+/g, '-');
    if (tag && !form.tags.includes(tag)) {
      set('tags', [...form.tags, tag]);
    }
    setTagInput('');
  }, [tagInput, form.tags]);

  function insertImage() {
    if (imageUrl && editor) {
      editor.chain().focus().setImage({ src: imageUrl, alt: 'Image' }).run();
      setImageUrl('');
    }
  }

  function insertYoutube() {
    if (embedUrl && editor) {
      editor.chain().focus().setYoutubeVideo({ src: embedUrl }).run();
      setEmbedUrl('');
    }
  }

  function addSource() {
    set('sources', [...form.sources, { source_name: '', source_url: '', source_date: '' }]);
  }

  function updateSource(idx: number, field: string, value: string) {
    const updated = form.sources.map((s, i) => i === idx ? { ...s, [field]: value } : s);
    set('sources', updated);
  }

  function removeSource(idx: number) {
    set('sources', form.sources.filter((_, i) => i !== idx));
  }

  async function handleSave() {
    if (!form.title.trim()) { setError('Başlık gerekli'); return; }
    if (!form.summary.trim()) { setError('Özet gerekli'); return; }
    if (!form.body_html || form.body_html === '<p></p>') { setError('İçerik gerekli'); return; }
    if (form.sources.filter(s => s.source_name && s.source_url).length === 0) {
      setError('En az bir kaynak gerekli (isim + URL)'); return;
    }
    setError('');
    setSaving(true);
    try {
      await onSave({
        ...form,
        slug: form.slug || autoSlug(form.title),
        sources: form.sources.filter(s => s.source_name && s.source_url),
      });
    } catch (e) {
      setError((e as Error).message);
    }
    setSaving(false);
  }

  const ToolbarBtn = ({ onClick, active, title, children }: {
    onClick: () => void; active?: boolean; title: string; children: React.ReactNode;
  }) => (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={cn(
        'px-2 py-1.5 rounded text-xs font-mono transition-colors',
        active ? 'bg-neon-cyan/20 text-neon-cyan' : 'text-ink-muted hover:text-ink hover:bg-white/5'
      )}
    >
      {children}
    </button>
  );

  return (
    <div className="space-y-6">
      {error && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 font-mono text-xs">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* ── Left: Main content ───────────────────────────────────────── */}
        <div className="lg:col-span-2 space-y-5">
          {/* Title */}
          <div>
            <label className={labelClass}>Başlık *</label>
            <input
              type="text"
              value={form.title}
              onChange={e => {
                set('title', e.target.value);
                if (!form.slug) set('slug', autoSlug(e.target.value));
              }}
              className={inputClass}
              placeholder="Haber başlığı..."
            />
          </div>

          {/* Summary */}
          <div>
            <label className={labelClass}>Özet (SEO) *</label>
            <textarea
              value={form.summary}
              onChange={e => set('summary', e.target.value)}
              rows={3}
              className={inputClass + ' resize-none'}
              placeholder="1-2 cümlelik özet..."
              maxLength={350}
            />
            <p className="font-mono text-[0.6rem] text-ink-dim mt-1">{form.summary.length}/350</p>
          </div>

          {/* Tiptap editor */}
          <div>
            <label className={labelClass}>İçerik *</label>
            <div className="border border-white/10 rounded-xl overflow-hidden bg-bg">
              {/* Toolbar */}
              <div className="flex flex-wrap items-center gap-0.5 p-2 border-b border-white/10 bg-bg-card">
                <ToolbarBtn onClick={() => editor?.chain().focus().toggleBold().run()} active={editor?.isActive('bold')} title="Bold"><strong>B</strong></ToolbarBtn>
                <ToolbarBtn onClick={() => editor?.chain().focus().toggleItalic().run()} active={editor?.isActive('italic')} title="Italic"><em>İ</em></ToolbarBtn>
                <ToolbarBtn onClick={() => editor?.chain().focus().toggleUnderline().run()} active={editor?.isActive('underline')} title="Underline"><u>U</u></ToolbarBtn>
                <div className="w-px h-5 bg-white/10 mx-1" />
                <ToolbarBtn onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()} active={editor?.isActive('heading', { level: 2 })} title="H2">H2</ToolbarBtn>
                <ToolbarBtn onClick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()} active={editor?.isActive('heading', { level: 3 })} title="H3">H3</ToolbarBtn>
                <div className="w-px h-5 bg-white/10 mx-1" />
                <ToolbarBtn onClick={() => editor?.chain().focus().toggleBulletList().run()} active={editor?.isActive('bulletList')} title="List">≡</ToolbarBtn>
                <ToolbarBtn onClick={() => editor?.chain().focus().toggleOrderedList().run()} active={editor?.isActive('orderedList')} title="Ordered">1.</ToolbarBtn>
                <ToolbarBtn onClick={() => editor?.chain().focus().toggleBlockquote().run()} active={editor?.isActive('blockquote')} title="Quote">"</ToolbarBtn>
                <div className="w-px h-5 bg-white/10 mx-1" />

                {/* Image insert */}
                <div className="flex items-center gap-1">
                  <input
                    type="url"
                    value={imageUrl}
                    onChange={e => setImageUrl(e.target.value)}
                    placeholder="Görsel URL..."
                    className="w-36 text-xs bg-bg border border-white/10 rounded px-2 py-1 text-ink-muted focus:outline-none focus:border-neon-cyan/40"
                    onKeyDown={e => e.key === 'Enter' && insertImage()}
                  />
                  <button type="button" onClick={insertImage} className="px-2 py-1 text-xs text-neon-cyan hover:text-neon-yellow font-mono transition-colors">IMG</button>
                </div>

                {/* YouTube embed */}
                <div className="flex items-center gap-1">
                  <input
                    type="url"
                    value={embedUrl}
                    onChange={e => setEmbedUrl(e.target.value)}
                    placeholder="YouTube URL..."
                    className="w-36 text-xs bg-bg border border-white/10 rounded px-2 py-1 text-ink-muted focus:outline-none focus:border-neon-pink/40"
                    onKeyDown={e => e.key === 'Enter' && insertYoutube()}
                  />
                  <button type="button" onClick={insertYoutube} className="px-2 py-1 text-xs text-neon-pink hover:text-neon-yellow font-mono transition-colors">▶</button>
                </div>
              </div>

              {/* Editor content area */}
              <div className="p-4 min-h-[320px]">
                <EditorContent editor={editor} />
              </div>
            </div>
          </div>

          {/* Cover image */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className={labelClass} style={{ marginBottom: 0 }}>Kapak Görseli URL</label>
                <button
                  type="button"
                  onClick={handleFindImage}
                  disabled={findingImage}
                  className="font-mono text-xs text-neon-cyan hover:text-neon-yellow disabled:opacity-50 disabled:cursor-wait transition-colors"
                >
                  {findingImage ? 'Aranıyor...' : 'AI ile Bul'}
                </button>
              </div>
              <input type="url" value={form.cover_url} onChange={e => set('cover_url', e.target.value)} className={inputClass} placeholder="https://..." />
              {findImageError && <p className="mt-1 text-xs text-red-400 font-mono">{findImageError}</p>}
            </div>
            <div>
              <label className={labelClass}>Görsel Alt Text</label>
              <input type="text" value={form.cover_alt} onChange={e => set('cover_alt', e.target.value)} className={inputClass} placeholder="Görsel açıklaması..." />
            </div>
          </div>

          {/* Cover preview */}
          {form.cover_url && (
            <div className="rounded-xl overflow-hidden border border-white/8" style={{ maxHeight: '200px' }}>
              <img src={form.cover_url} alt={form.cover_alt} className="w-full h-full object-cover" style={{ maxHeight: '200px' }} onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
            </div>
          )}

          {/* Sources (mandatory) */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className={labelClass}>Kaynaklar * (en az 1)</label>
              <button type="button" onClick={addSource} className="font-mono text-xs text-neon-cyan hover:text-neon-yellow transition-colors">+ Kaynak Ekle</button>
            </div>
            <div className="space-y-3">
              {form.sources.map((src, idx) => (
                <div key={idx} className="grid grid-cols-[1fr,1fr,auto,auto] gap-2 items-start">
                  <input type="text" value={src.source_name} onChange={e => updateSource(idx, 'source_name', e.target.value)} className={inputClass} placeholder="Kaynak adı" />
                  <input type="url" value={src.source_url} onChange={e => updateSource(idx, 'source_url', e.target.value)} className={inputClass} placeholder="https://..." />
                  <input type="date" value={src.source_date} onChange={e => updateSource(idx, 'source_date', e.target.value)} className={inputClass + ' w-auto'} />
                  {form.sources.length > 1 && (
                    <button type="button" onClick={() => removeSource(idx)} className="mt-0.5 text-red-400 hover:text-red-300 font-mono text-sm transition-colors px-2">✕</button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── Right: Metadata ──────────────────────────────────────────── */}
        <div className="space-y-5">
          {/* Publish / Draft */}
          <div>
            <label className={labelClass}>Durum</label>
            <select value={form.status} onChange={e => set('status', e.target.value)} className={selectClass}>
              <option value="published">Yayınla</option>
              <option value="draft">Taslak</option>
            </select>
          </div>

          {/* Locale */}
          <div>
            <label className={labelClass}>Dil</label>
            <select value={form.locale} onChange={e => set('locale', e.target.value)} className={selectClass}>
              {LOCALES.map(l => <option key={l.value} value={l.value}>{l.label}</option>)}
            </select>
          </div>

          {/* Category */}
          <div>
            <label className={labelClass}>Kategori</label>
            <select value={form.category} onChange={e => set('category', e.target.value)} className={selectClass}>
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          {/* Trust label */}
          <div>
            <label className={labelClass}>Güven Etiketi</label>
            <div className="space-y-2">
              {TRUST_LABELS.map(label => (
                <label key={label} className={cn(
                  'flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all',
                  form.trust_label === label ? 'border-neon-cyan/30 bg-neon-cyan/5' : 'border-white/8 hover:border-white/15',
                )}>
                  <input type="radio" name="trust_label" value={label} checked={form.trust_label === label} onChange={() => set('trust_label', label)} className="sr-only" />
                  <TrustBadge label={label} compact />
                  <span className="font-mono text-xs text-ink-muted capitalize">{label.replace('_', ' ')}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Slug */}
          <div>
            <label className={labelClass}>Slug (URL)</label>
            <input type="text" value={form.slug} onChange={e => set('slug', e.target.value)} className={inputClass} placeholder="otomatik-olusturulur" />
          </div>

          {/* Author */}
          <div>
            <label className={labelClass}>Yazar</label>
            <input type="text" value={form.author_name} onChange={e => set('author_name', e.target.value)} className={inputClass} />
          </div>

          {/* Tags */}
          <div>
            <label className={labelClass}>Etiketler</label>
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                value={tagInput}
                onChange={e => setTagInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addTag(); } }}
                className={inputClass + ' flex-1'}
                placeholder="etiket-ekle"
              />
              <button type="button" onClick={addTag} className="px-3 py-2 rounded-xl border border-white/10 text-ink-muted hover:text-neon-cyan hover:border-neon-cyan/30 font-mono text-xs transition-all">+</button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {form.tags.map(tag => (
                <button key={tag} type="button" onClick={() => set('tags', form.tags.filter(t => t !== tag))} className="px-2 py-1 rounded-lg bg-white/5 border border-white/10 font-mono text-xs text-ink-muted hover:border-red-500/30 hover:text-red-400 transition-all">
                  {tag} ✕
                </button>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col gap-3 pt-4 border-t border-white/8">
            <button type="button" onClick={handleSave} disabled={saving} className="btn-neon justify-center disabled:opacity-50">
              {saving ? 'Kaydediliyor...' : saveLabel}
            </button>
            {onCancel && (
              <button type="button" onClick={onCancel} className="btn-ghost justify-center text-sm">İptal</button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
