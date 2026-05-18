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
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const theoriesBase = locale === 'tr' ? 'teoriler' : locale === 'es' ? 'teorias' : locale === 'de' ? 'theorien' : 'theories';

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

    const { data, error: err } = await sb
      .from('theories')
      .insert({
        author_id: user.id,
        locale,
        title: title.trim(),
        summary: summary.trim(),
        body_html: bodyHtml,
        cover_url: coverUrl.trim() || null,
        tags,
      })
      .select('id')
      .single();

    if (err || !data) {
      setError('Failed to create theory. Please try again.');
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
      <div>
        <label className="block text-xs font-mono uppercase tracking-widest text-ink-muted mb-1.5">Title *</label>
        <input type="text" value={title} onChange={e => setTitle(e.target.value)} maxLength={200} required placeholder="Your compelling theory title..." className={inputClass} />
      </div>

      <div>
        <label className="block text-xs font-mono uppercase tracking-widest text-ink-muted mb-1.5">Summary *</label>
        <textarea value={summary} onChange={e => setSummary(e.target.value)} rows={3} maxLength={500} required placeholder="A brief TL;DR of your theory (max 500 chars)..." className={cn(inputClass, 'resize-none')} />
        <p className="text-xs text-ink-muted mt-1 text-right">{summary.length}/500</p>
      </div>

      <div>
        <label className="block text-xs font-mono uppercase tracking-widest text-ink-muted mb-1.5">Cover Image URL</label>
        <input type="url" value={coverUrl} onChange={e => setCoverUrl(e.target.value)} placeholder="https://..." className={inputClass} />
      </div>

      <div>
        <label className="block text-xs font-mono uppercase tracking-widest text-ink-muted mb-1.5">Full Theory *</label>
        <textarea value={body} onChange={e => setBody(e.target.value)} required rows={14} maxLength={50000} placeholder="Write your full theory here. Include evidence, trailer references, Rockstar hints, and your analysis..." className={cn(inputClass, 'resize-y min-h-[300px]')} />
        <p className="text-xs text-ink-muted mt-1 text-right">{body.length}/50000</p>
      </div>

      <div>
        <label className="block text-xs font-mono uppercase tracking-widest text-ink-muted mb-1.5">Tags</label>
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
            <input type="text" value={tagInput} onChange={e => setTagInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addTag(); } }} maxLength={30} placeholder="Add tag..." className={cn(inputClass, 'flex-1 py-2.5')} />
            <button type="button" onClick={addTag} className="btn-ghost text-sm px-4 py-2">Add</button>
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-red-400 text-sm">{error}</div>
      )}

      <div className="flex gap-3 pt-2">
        <button type="submit" disabled={loading || !title.trim() || !summary.trim() || !body.trim()} className="btn-neon flex-1">
          {loading ? 'Submitting...' : '🔍 Submit Theory'}
        </button>
        <a href={`/${locale}/${theoriesBase}`} className="btn-ghost px-6 py-3">Cancel</a>
      </div>
    </form>
  );
}
