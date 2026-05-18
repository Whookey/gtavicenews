'use client';

import { useState, useCallback, useRef } from 'react';
import { cn } from '@/lib/utils';
import { createClient } from '@/lib/supabase/client';

interface VoteButtonsProps {
  targetId: string;
  targetType: 'thread' | 'reply';
  initialScore: number;
  userVote: number | null;
  isLocked?: boolean;
  locale: string;
  compact?: boolean;
}

export default function VoteButtons({
  targetId,
  targetType,
  initialScore,
  userVote: initialVote,
  isLocked,
  locale,
  compact,
}: VoteButtonsProps) {
  const [score, setScore] = useState(initialScore);
  const [vote, setVote] = useState<number | null>(initialVote);
  const [loading, setLoading] = useState(false);
  const pendingRef = useRef(false);

  const castVote = useCallback(async (value: 1 | -1) => {
    if (isLocked || pendingRef.current) return;
    pendingRef.current = true;
    setLoading(true);

    const sb = createClient();
    const { data: { user } } = await sb.auth.getUser();

    if (!user) {
      window.location.href = `/${locale}/auth/login`;
      pendingRef.current = false;
      setLoading(false);
      return;
    }

    const table = targetType === 'thread' ? 'thread_votes' : 'reply_votes';
    const idField = targetType === 'thread' ? 'thread_id' : 'reply_id';

    // Optimistic update
    const prevScore = score;
    const prevVote = vote;

    if (vote === value) {
      setScore(s => s - value);
      setVote(null);
    } else {
      const delta = value - (vote ?? 0);
      setScore(s => s + delta);
      setVote(value);
    }

    try {
      if (vote === value) {
        const { error } = await sb.from(table).delete()
          .eq(idField, targetId).eq('user_id', user.id);
        if (error) throw error;
      } else {
        const { error } = await sb.from(table).upsert(
          { [idField]: targetId, user_id: user.id, value },
          { onConflict: `user_id,${idField}` }
        );
        if (error) throw error;
      }
    } catch {
      // Revert on error
      setScore(prevScore);
      setVote(prevVote);
    } finally {
      pendingRef.current = false;
      setLoading(false);
    }
  }, [targetId, targetType, vote, score, isLocked, locale]);

  const btnBase = 'flex items-center justify-center rounded-lg border transition-all duration-150 active:scale-90 select-none';
  const size = compact ? 'w-8 h-8 min-w-[32px]' : 'w-11 h-11 min-w-[44px]';

  return (
    <div className="flex items-center gap-1.5">
      <button
        onClick={() => castVote(1)}
        disabled={loading || !!isLocked}
        aria-label="Upvote"
        aria-pressed={vote === 1}
        className={cn(
          btnBase, size,
          vote === 1
            ? 'bg-neon-yellow/15 border-neon-yellow/50 text-neon-yellow'
            : 'border-white/10 text-ink-muted hover:border-neon-yellow/40 hover:text-neon-yellow hover:bg-neon-yellow/5',
          (loading || isLocked) && 'opacity-40 cursor-not-allowed'
        )}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
          <path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3H14z"/>
        </svg>
      </button>

      <span
        className={cn(
          'min-w-[2.2rem] text-center text-sm font-mono font-bold tabular-nums transition-colors',
          score > 0 ? 'text-neon-yellow' : score < 0 ? 'text-red-400' : 'text-ink-muted'
        )}
        aria-label={`Score: ${score}`}
      >
        {score > 0 ? '+' : ''}{score}
      </span>

      <button
        onClick={() => castVote(-1)}
        disabled={loading || !!isLocked}
        aria-label="Downvote"
        aria-pressed={vote === -1}
        className={cn(
          btnBase, size,
          vote === -1
            ? 'bg-red-500/15 border-red-500/50 text-red-400'
            : 'border-white/10 text-ink-muted hover:border-red-400/40 hover:text-red-400 hover:bg-red-500/5',
          (loading || isLocked) && 'opacity-40 cursor-not-allowed'
        )}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
          <path d="M10 15v4a3 3 0 0 0 3 3l4-9V2H5.72a2 2 0 0 0-2 1.7l-1.38 9a2 2 0 0 0 2 2.3H10z"/>
        </svg>
      </button>
    </div>
  );
}
