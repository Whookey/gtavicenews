'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { cn } from '@/lib/utils';
import type { ForumCategory, Locale } from '@/types';

interface Props {
  categories: ForumCategory[];
  locale: Locale;
  defaultCategory?: string;
}

export default function CreateThreadForm({ categories, locale, defaultCategory }: Props) {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [categoryId, setCategoryId] = useState(
    categories.find(c => c.slug === defaultCategory)?.id ?? categories[0]?.id ?? ''
  );
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const forumBase = locale === 'es' ? 'foro' : 'forum';

  function addTag() {
    const cleaned = tagInput.trim().toLowerCase().replace(/[^a-z0-9-_]/g, '');
    if (cleaned && !tags.includes(cleaned) && tags.length < 5) {
      setTags(t => [...t, cleaned]);
      setTagInput('');
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !body.trim() || !categoryId) return;
    setLoading(true);
    setError(null);

    const sb = createClient();
    const { data: { user } } = await sb.auth.getUser();
    if (!user) {
      window.location.href = `/${locale}/auth/login`;
      return;
    }

    const bodyHtml = body
      .split('\n\n')
      .map(p => `<p>${p.replace(/\n/g, '<br>')}</p>`)
      .join('');

    const { data, error: err } = await sb
      .from('forum_threads')
      .insert({
        category_id: categoryId,
        author_id: user.id,
        locale,
        title: title.trim(),
        body_html: bodyHtml,
        tags,
      })
      .select('id, category_id')
      .single();

    if (err || !data) {
      setError('Failed to create thread. Please try again.');
      setLoading(false);
      return;
    }

    const { data: cat } = await sb
      .from('forum_categories')
      .select('slug')
      .eq('id', categoryId)
      .single();

    const catSlug = (cat as { slug: string } | null)?.slug ?? 'general';
    window.location.href = `/${locale}/${forumBase}/${catSlug}/${(data as { id: string }).id}`;
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Category */}
      <div>
        <label className="block text-xs font-mono uppercase tracking-widest text-ink-muted mb-1.5">
          Category *
        </label>
        <select
          value={categoryId}
          onChange={e => setCategoryId(e.target.value)}
          required
          className={cn(
            'w-full bg-bg-card border border-white/10 rounded-xl px-4 py-3 text-ink',
            'focus:outline-none focus:border-neon-cyan/60 focus:ring-1 focus:ring-neon-cyan/20 transition-colors'
          )}
        >
          {categories.map(cat => {
            const name = (cat as Record<string, unknown>)[`name_${locale}`] as string ?? cat.name_en;
            return (
              <option key={cat.id} value={cat.id}>
                {cat.icon} {name}
              </option>
            );
          })}
        </select>
      </div>

      {/* Title */}
      <div>
        <label className="block text-xs font-mono uppercase tracking-widest text-ink-muted mb-1.5">
          Title *
        </label>
        <input
          type="text"
          value={title}
          onChange={e => setTitle(e.target.value)}
          maxLength={200}
          required
          placeholder="Enter a clear, descriptive title..."
          className={cn(
            'w-full bg-bg-card border border-white/10 rounded-xl px-4 py-3 text-ink',
            'placeholder:text-ink-muted/50 focus:outline-none focus:border-neon-cyan/60',
            'focus:ring-1 focus:ring-neon-cyan/20 transition-colors'
          )}
        />
        <p className="text-xs text-ink-muted mt-1 text-right">{title.length}/200</p>
      </div>

      {/* Body */}
      <div>
        <label className="block text-xs font-mono uppercase tracking-widest text-ink-muted mb-1.5">
          Content *
        </label>
        <textarea
          value={body}
          onChange={e => setBody(e.target.value)}
          required
          rows={10}
          maxLength={50000}
          placeholder="Write your post content here... Use two blank lines to separate paragraphs."
          className={cn(
            'w-full bg-bg-card border border-white/10 rounded-xl px-4 py-3 text-ink resize-y min-h-[200px]',
            'placeholder:text-ink-muted/50 focus:outline-none focus:border-neon-cyan/60',
            'focus:ring-1 focus:ring-neon-cyan/20 transition-colors'
          )}
        />
        <p className="text-xs text-ink-muted mt-1 text-right">{body.length}/50000</p>
      </div>

      {/* Tags */}
      <div>
        <label className="block text-xs font-mono uppercase tracking-widest text-ink-muted mb-1.5">
          Tags (max 5)
        </label>
        <div className="flex items-center gap-2 mb-2 flex-wrap">
          {tags.map(tag => (
            <span key={tag} className="flex items-center gap-1 rounded-full bg-neon-cyan/10 border border-neon-cyan/30 text-neon-cyan px-3 py-1 text-xs">
              #{tag}
              <button type="button" onClick={() => setTags(t => t.filter(x => x !== tag))} className="hover:text-red-400 ml-1">×</button>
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
              placeholder="Add a tag..."
              className={cn(
                'flex-1 bg-bg-card border border-white/10 rounded-xl px-4 py-2.5 text-sm text-ink',
                'placeholder:text-ink-muted/50 focus:outline-none focus:border-neon-cyan/60 transition-colors'
              )}
            />
            <button type="button" onClick={addTag} className="btn-ghost text-sm px-4 py-2">
              Add
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-red-400 text-sm">
          {error}
        </div>
      )}

      <div className="flex gap-3 pt-2">
        <button type="submit" disabled={loading || !title.trim() || !body.trim()} className="btn-neon flex-1">
          {loading ? 'Creating...' : 'Post Thread'}
        </button>
        <a href={`/${locale}/${forumBase}`} className="btn-ghost px-6 py-3">
          Cancel
        </a>
      </div>
    </form>
  );
}
