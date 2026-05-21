'use client';

import { useState, useCallback } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import Link from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import Underline from '@tiptap/extension-underline';
import TextAlign from '@tiptap/extension-text-align';
import { cn } from '@/lib/utils';

export interface GuideFormData {
  locale: string;
  slug: string;
  title: string;
  summary: string;
  body_html: string;
  category: string;
  game_tag: string;
  difficulty: string;
  cover_url: string;
  cover_alt: string;
  game_key: string;
  status: string;
}

interface Props {
  initial?: Partial<GuideFormData>;
  onSave: (data: GuideFormData) => Promise<void>;
  onCancel?: () => void;
  saveLabel?: string;
}

const LOCALES    = [{ value: 'tr', label: '🇹🇷 Türkçe' }, { value: 'en', label: '🇺🇸 English' }, { value: 'es', label: '🇪🇸 Español' }, { value: 'de', label: '🇩🇪 Deutsch' }];
const CATEGORIES = ['beginner', 'intermediate', 'advanced', 'secrets', 'story', 'online', 'modding', 'other'];
const GAME_TAGS  = [
  { value: 'gta_vi', label: '🔥 GTA VI' },
  { value: 'gta_v',  label: '⭐ GTA V' },
  { value: 'gta_iv', label: '🗽 GTA IV' },
  { value: 'san_andreas', label: '🏙️ San Andreas' },
  { value: 'vice_city', label: '🌴 Vice City' },
  { value: 'liberty_city', label: '🗽 Liberty City Stories' },
  { value: 'gta_iii', label: '🏛️ GTA III' },
  { value: 'other', label: '◈ Diğer' },
];
const DIFFICULTIES = [
  { value: 'beginner', label: '🟢 Başlangıç' },
  { value: 'intermediate', label: '🟡 Orta' },
  { value: 'advanced', label: '🔴 İleri' },
];
const GAME_KEYS = ['gta6', 'gta_online', 'gta5', 'gta4', 'gta_sa', 'gta_vc', 'gta3', 'gta_series'];

const inputClass = 'w-full bg-bg border border-white/10 rounded-xl px-4 py-2.5 text-ink font-sans text-sm focus:outline-none focus:border-neon-cyan/50 focus:ring-1 focus:ring-neon-cyan/30 transition-all';
const labelClass = 'block font-mono text-xs text-ink-dim tracking-widests uppercase mb-1.5';

export default function GuideEditor({ initial, onSave, onCancel, saveLabel = 'Kaydet' }: Props) {
  const [form, setForm] = useState<GuideFormData>({
    locale:     initial?.locale    ?? 'tr',
    slug:       initial?.slug      ?? '',
    title:      initial?.title     ?? '',
    summary:    initial?.summary   ?? '',
    body_html:  initial?.body_html ?? '',
    category:   initial?.category  ?? 'beginner',
    game_tag:   initial?.game_tag  ?? 'gta_vi',
    difficulty: initial?.difficulty ?? 'beginner',
    cover_url:  initial?.cover_url ?? '',
    cover_alt:  initial?.cover_alt ?? '',
    game_key:   initial?.game_key  ?? 'gta6',
    status:     initial?.status    ?? 'published',
  });
  const [saving, setSaving] = useState(false);
  const [error,  setError]  = useState('');
  const [saved,  setSaved]  = useState(false);

  const set = useCallback((field: keyof GuideFormData, value: string) => {
    setForm(f => ({ ...f, [field]: value }));
    if (field === 'title' && !initial?.slug) {
      const slug = value.toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .trim().replace(/\s+/g, '-') + '-' + Date.now().toString(36);
      setForm(f => ({ ...f, slug }));
    }
  }, [initial?.slug]);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3] } }),
      Underline,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Link.configure({ openOnClick: false }),
      Image.configure({ HTMLAttributes: { class: 'rounded-xl max-w-full border border-white/10 my-4' } }),
      Placeholder.configure({ placeholder: 'Rehber içeriğini buraya yaz...' }),
    ],
    content: form.body_html,
    onUpdate: ({ editor }) => setForm(f => ({ ...f, body_html: editor.getHTML() })),
    editorProps: {
      attributes: { class: 'prose prose-invert max-w-none min-h-[300px] focus:outline-none text-ink text-sm leading-relaxed' },
    },
  });

  async function handleSave() {
    if (!form.title.trim() || !form.summary.trim()) { setError('Başlık ve özet zorunlu'); return; }
    setSaving(true);
    setError('');
    try {
      await onSave(form);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (e: unknown) {
      setError((e as Error).message ?? 'Hata oluştu');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[1fr_300px] gap-6">
      {/* ── Main content ── */}
      <div className="space-y-5">
        {/* Title */}
        <div>
          <label className={labelClass}>Başlık *</label>
          <input type="text" value={form.title} onChange={e => set('title', e.target.value)} className={inputClass} placeholder="Rehber başlığı..." />
        </div>

        {/* Slug */}
        <div>
          <label className={labelClass}>Slug</label>
          <input type="text" value={form.slug} onChange={e => set('slug', e.target.value)} className={inputClass} placeholder="url-slug-buraya" />
        </div>

        {/* Summary */}
        <div>
          <label className={labelClass}>Özet *</label>
          <textarea value={form.summary} onChange={e => set('summary', e.target.value)} rows={2} className={cn(inputClass, 'resize-none')} placeholder="Kısa özet..." />
        </div>

        {/* Body editor */}
        <div>
          <label className={labelClass}>İçerik *</label>
          <div className="border border-white/10 rounded-xl overflow-hidden bg-bg">
            {/* Toolbar */}
            <div className="flex flex-wrap gap-1 px-3 py-2 border-b border-white/8 bg-bg-card">
              {[
                { label: 'B',  action: () => editor?.chain().focus().toggleBold().run() },
                { label: 'I',  action: () => editor?.chain().focus().toggleItalic().run() },
                { label: 'H2', action: () => editor?.chain().focus().toggleHeading({ level: 2 }).run() },
                { label: 'H3', action: () => editor?.chain().focus().toggleHeading({ level: 3 }).run() },
                { label: '•',  action: () => editor?.chain().focus().toggleBulletList().run() },
                { label: '1.', action: () => editor?.chain().focus().toggleOrderedList().run() },
              ].map(btn => (
                <button key={btn.label} type="button" onClick={btn.action}
                  className="px-2 py-1 rounded text-xs font-mono text-ink-muted hover:text-neon-cyan hover:bg-white/5 transition-all"
                >{btn.label}</button>
              ))}
            </div>
            <div className="p-4 min-h-[300px]">
              <EditorContent editor={editor} />
            </div>
          </div>
        </div>

        {/* Cover */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>Kapak Görseli URL</label>
            <input type="url" value={form.cover_url} onChange={e => set('cover_url', e.target.value)} className={inputClass} placeholder="https://..." />
          </div>
          <div>
            <label className={labelClass}>Görsel Alt Text</label>
            <input type="text" value={form.cover_alt} onChange={e => set('cover_alt', e.target.value)} className={inputClass} placeholder="Görsel açıklaması..." />
          </div>
        </div>

        {form.cover_url && (
          <div className="rounded-xl overflow-hidden border border-white/8" style={{ maxHeight: '200px' }}>
            <img src={form.cover_url} alt={form.cover_alt} className="w-full h-full object-cover" style={{ maxHeight: '200px' }} onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
          </div>
        )}

        {error && <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-red-400 text-sm">{error}</div>}
        {saved && <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-3 text-emerald-400 text-sm">✓ Kaydedildi!</div>}

        <div className="flex gap-3">
          <button onClick={handleSave} disabled={saving} className="btn-neon flex-1 disabled:opacity-50">
            {saving ? 'Kaydediliyor...' : saveLabel}
          </button>
          {onCancel && (
            <button onClick={onCancel} className="btn-ghost px-5 py-2.5">İptal</button>
          )}
        </div>
      </div>

      {/* ── Right metadata ── */}
      <div className="space-y-5">
        <div>
          <label className={labelClass}>Durum</label>
          <select value={form.status} onChange={e => set('status', e.target.value)} className={inputClass}>
            <option value="published">Yayınla</option>
            <option value="draft">Taslak</option>
          </select>
        </div>
        <div>
          <label className={labelClass}>Dil</label>
          <select value={form.locale} onChange={e => set('locale', e.target.value)} className={inputClass}>
            {LOCALES.map(l => <option key={l.value} value={l.value}>{l.label}</option>)}
          </select>
        </div>
        <div>
          <label className={labelClass}>Oyun</label>
          <select value={form.game_tag} onChange={e => set('game_tag', e.target.value)} className={inputClass}>
            {GAME_TAGS.map(g => <option key={g.value} value={g.value}>{g.label}</option>)}
          </select>
        </div>
        <div>
          <label className={labelClass}>Zorluk</label>
          <select value={form.difficulty} onChange={e => set('difficulty', e.target.value)} className={inputClass}>
            {DIFFICULTIES.map(d => <option key={d.value} value={d.value}>{d.label}</option>)}
          </select>
        </div>
        <div>
          <label className={labelClass}>Kategori</label>
          <select value={form.category} onChange={e => set('category', e.target.value)} className={inputClass}>
            {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label className={labelClass}>game_key</label>
          <select value={form.game_key} onChange={e => set('game_key', e.target.value)} className={inputClass}>
            {GAME_KEYS.map(k => <option key={k} value={k}>{k}</option>)}
          </select>
        </div>
      </div>
    </div>
  );
}
