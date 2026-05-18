'use client';

import { useState, useCallback, useRef } from 'react';
import { cn } from '@/lib/utils';
import { createClient } from '@/lib/supabase/client';
import type { TheoryVerdict, Locale } from '@/types';

interface Props {
  theoryId: string;
  initialLikely: number;
  initialPossible: number;
  initialFake: number;
  userVerdict: TheoryVerdict | null;
  locale: Locale;
}

const VERDICTS: { key: TheoryVerdict; label: string; emoji: string; color: string; activeClass: string }[] = [
  { key: 'likely',   label: 'Likely',    emoji: '✅', color: '#22c55e', activeClass: 'bg-emerald-500/15 border-emerald-500/50 text-emerald-400' },
  { key: 'possible', label: 'Possible',  emoji: '🤔', color: '#ffd37a', activeClass: 'bg-neon-yellow/15 border-neon-yellow/50 text-neon-yellow' },
  { key: 'fake',     label: 'Unlikely',  emoji: '❌', color: '#ef4444', activeClass: 'bg-red-500/15 border-red-500/50 text-red-400' },
];

export default function CredibilityVoting({ theoryId, initialLikely, initialPossible, initialFake, userVerdict: initial, locale }: Props) {
  const [verdict, setVerdict] = useState<TheoryVerdict | null>(initial);
  const [counts, setCounts] = useState({ likely: initialLikely, possible: initialPossible, fake: initialFake });
  const [activeBtn, setActiveBtn] = useState<TheoryVerdict | null>(null);
  const pendingRef = useRef(false);

  const total = counts.likely + counts.possible + counts.fake;

  const castVerdict = useCallback(async (v: TheoryVerdict) => {
    if (pendingRef.current) return;
    pendingRef.current = true;
    setActiveBtn(v);

    const sb = createClient();
    const { data: { user } } = await sb.auth.getUser();

    if (!user) {
      window.location.href = `/${locale}/auth/login`;
      pendingRef.current = false;
      setActiveBtn(null);
      return;
    }

    const prevVerdict = verdict;
    const prevCounts = { ...counts };

    // Optimistic
    if (verdict === v) {
      setVerdict(null);
      setCounts(c => ({ ...c, [v]: Math.max(0, c[v] - 1) }));
    } else {
      setVerdict(v);
      setCounts(c => ({
        ...c,
        [v]: c[v] + 1,
        ...(prevVerdict ? { [prevVerdict]: Math.max(0, c[prevVerdict] - 1) } : {}),
      }));
    }

    try {
      if (verdict === v) {
        const { error } = await sb.from('theory_votes').delete()
          .eq('theory_id', theoryId).eq('user_id', user.id);
        if (error) throw error;
      } else {
        const { error } = await sb.from('theory_votes').upsert(
          { theory_id: theoryId, user_id: user.id, verdict: v },
          { onConflict: 'user_id,theory_id' }
        );
        if (error) throw error;
      }
    } catch {
      setVerdict(prevVerdict);
      setCounts(prevCounts);
    } finally {
      pendingRef.current = false;
      setActiveBtn(null);
    }
  }, [theoryId, verdict, counts, locale]);

  return (
    <div className="glass rounded-xl border border-white/10 p-4 sm:p-5">
      <h3 className="font-display text-lg tracking-wide text-neon-yellow mb-4">Cast Your Verdict</h3>

      <div className="grid grid-cols-3 gap-2 sm:gap-3 mb-4">
        {VERDICTS.map(v => {
          const pct = total > 0 ? Math.round((counts[v.key] / total) * 100) : 0;
          const isActive = verdict === v.key;
          const isLoading = activeBtn === v.key;
          return (
            <button
              key={v.key}
              onClick={() => castVerdict(v.key)}
              disabled={!!activeBtn}
              aria-pressed={isActive}
              className={cn(
                'flex flex-col items-center gap-1.5 rounded-xl border p-2.5 sm:p-3 transition-all duration-150 active:scale-95 select-none',
                isActive ? v.activeClass : 'border-white/10 text-ink-muted hover:border-white/20',
                !!activeBtn && !isLoading && 'opacity-60',
                isLoading && 'opacity-80'
              )}
            >
              <span className="text-xl sm:text-2xl">{v.emoji}</span>
              <span className="text-[0.7rem] sm:text-xs font-medium">{v.label}</span>
              <span className="font-mono text-sm font-bold tabular-nums" style={{ color: isActive ? undefined : v.color }}>
                {counts[v.key]}
              </span>
              <span className="text-[0.58rem] text-ink-muted">{pct}%</span>
            </button>
          );
        })}
      </div>

      {total > 0 && (
        <div className="flex h-2 rounded-full overflow-hidden gap-px mb-2">
          {counts.likely > 0 && <div className="bg-emerald-500 transition-all" style={{ width: `${Math.round((counts.likely / total) * 100)}%` }} />}
          {counts.possible > 0 && <div className="bg-neon-yellow transition-all" style={{ width: `${Math.round((counts.possible / total) * 100)}%` }} />}
          {counts.fake > 0 && <div className="bg-red-500 transition-all" style={{ width: `${Math.round((counts.fake / total) * 100)}%` }} />}
        </div>
      )}
      <p className="text-[0.65rem] text-ink-muted text-center">{total} {total === 1 ? 'vote' : 'votes'} cast</p>
    </div>
  );
}
