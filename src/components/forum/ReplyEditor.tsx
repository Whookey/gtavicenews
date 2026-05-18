'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { cn } from '@/lib/utils';

interface ReplyEditorProps {
  threadId: string;
  parentId?: string;
  locale: string;
  onSuccess?: () => void;
  onCancel?: () => void;
  placeholder?: string;
}

export default function ReplyEditor({
  threadId,
  parentId,
  locale,
  onSuccess,
  onCancel,
  placeholder = 'Write your reply...',
}: ReplyEditorProps) {
  const [body, setBody] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;
    setLoading(true);
    setError(null);

    const sb = createClient();
    const { data: { user } } = await sb.auth.getUser();

    if (!user) {
      window.location.href = `/${locale}/auth/login?redirectTo=${window.location.pathname}`;
      return;
    }

    const bodyHtml = body
      .split('\n\n')
      .map(p => `<p>${p.replace(/\n/g, '<br>')}</p>`)
      .join('');

    const { error: err } = await sb.from('forum_replies').insert({
      thread_id: threadId,
      author_id: user.id,
      parent_id: parentId ?? null,
      body_html: bodyHtml,
    });

    if (err) {
      setError('Failed to post reply. Please try again.');
      setLoading(false);
      return;
    }

    setBody('');
    setLoading(false);
    onSuccess?.();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <textarea
        value={body}
        onChange={e => setBody(e.target.value)}
        placeholder={placeholder}
        rows={5}
        maxLength={10000}
        className={cn(
          'w-full bg-bg-card border border-white/10 rounded-xl px-4 py-3 text-ink resize-y',
          'placeholder:text-ink-muted/50 focus:outline-none focus:border-neon-cyan/60',
          'focus:ring-1 focus:ring-neon-cyan/20 transition-colors min-h-[120px]'
        )}
      />

      {error && (
        <p className="text-red-400 text-sm">{error}</p>
      )}

      <div className="flex items-center justify-between">
        <span className="text-xs text-ink-muted tabular-nums">{body.length}/10000</span>
        <div className="flex gap-2">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="btn-ghost text-sm px-4 py-2"
            >
              Cancel
            </button>
          )}
          <button
            type="submit"
            disabled={loading || !body.trim()}
            className="btn-neon text-sm px-5 py-2"
          >
            {loading ? 'Posting...' : 'Post Reply'}
          </button>
        </div>
      </div>
    </form>
  );
}
