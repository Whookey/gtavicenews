'use client';

import { useState, useEffect } from 'react';
import type { Locale } from '@/types';

interface PollOption {
  id: string;
  label_en: string;
  label_tr: string;
  label_es: string;
  label_de: string;
}

interface PollData {
  id: string;
  question_en: string;
  question_tr: string;
  question_es: string;
  question_de: string;
  options: PollOption[];
}

interface PollResponse {
  poll: PollData | null;
  counts?: Record<string, number>;
  totalVotes?: number;
  userVote?: string | null;
  isAuthenticated?: boolean;
}

function L(loc: string, tr: string, es: string, de: string, en: string) {
  return loc === 'tr' ? tr : loc === 'es' ? es : loc === 'de' ? de : en;
}

function questionFor(poll: PollData, loc: string) {
  return loc === 'tr' ? poll.question_tr : loc === 'es' ? poll.question_es : loc === 'de' ? poll.question_de : poll.question_en;
}

function labelFor(opt: PollOption, loc: string) {
  return loc === 'tr' ? opt.label_tr : loc === 'es' ? opt.label_es : loc === 'de' ? opt.label_de : opt.label_en;
}

export default function PollWidget({ locale }: { locale: Locale }) {
  const [data, setData] = useState<PollResponse | null>(null);
  const [voting, setVoting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/polls/active')
      .then(r => r.json())
      .then(setData)
      .catch(() => setData({ poll: null }));
  }, []);

  if (data === null) {
    return (
      <div className="glass rounded-2xl border border-white/8 p-5">
        <div className="skeleton h-5 w-40 rounded mb-4" />
        <div className="space-y-2">
          <div className="skeleton h-10 rounded-lg" />
          <div className="skeleton h-10 rounded-lg" />
        </div>
      </div>
    );
  }

  if (!data.poll) return null;

  const { poll, counts = {}, totalVotes = 0, userVote, isAuthenticated } = data;
  const hasVoted = Boolean(userVote);

  async function vote(optionId: string) {
    if (!isAuthenticated) {
      window.location.href = `/${locale}/auth/login`;
      return;
    }
    setVoting(true);
    setError(null);
    try {
      const res = await fetch('/api/polls/vote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pollId: poll!.id, optionId }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? 'Vote failed');
      setData(prev => prev && ({
        ...prev,
        userVote: optionId,
        counts: { ...prev.counts, [optionId]: (prev.counts?.[optionId] ?? 0) + 1 },
        totalVotes: (prev.totalVotes ?? 0) + 1,
      }));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Vote failed');
    } finally {
      setVoting(false);
    }
  }

  return (
    <div className="glass rounded-2xl border border-neon-yellow/20 p-5" style={{ background: 'linear-gradient(135deg, rgba(255,211,122,0.04), rgba(93,242,255,0.04))' }}>
      <div className="flex items-center gap-2 mb-3">
        <span className="text-lg" aria-hidden>🗳️</span>
        <span className="font-mono text-[0.62rem] tracking-[0.3em] uppercase text-neon-yellow">
          {L(locale, "Günün Anketi", 'Encuesta del Día', 'Umfrage des Tages', "Today's Poll")}
        </span>
      </div>
      <h3 className="text-sm font-medium text-ink mb-4 leading-snug">{questionFor(poll, locale)}</h3>

      <div className="space-y-2">
        {poll.options.map(opt => {
          const voteCount = counts[opt.id] ?? 0;
          const pct = totalVotes > 0 ? Math.round((voteCount / totalVotes) * 100) : 0;
          const isMine = userVote === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              disabled={hasVoted || voting}
              onClick={() => vote(opt.id)}
              className={`relative w-full text-left rounded-lg border overflow-hidden transition-all ${
                isMine ? 'border-neon-yellow/60' : 'border-white/10 hover:border-neon-cyan/30'
              } ${hasVoted ? 'cursor-default' : 'cursor-pointer'}`}
            >
              {hasVoted && (
                <div
                  className="absolute inset-y-0 left-0 bg-neon-yellow/10 transition-all duration-500"
                  style={{ width: `${pct}%` }}
                  aria-hidden
                />
              )}
              <div className="relative flex items-center justify-between px-3 py-2.5">
                <span className="text-xs text-ink flex items-center gap-1.5">
                  {isMine && <span className="text-neon-yellow">✓</span>}
                  {labelFor(opt, locale)}
                </span>
                {hasVoted && (
                  <span className="text-xs font-mono text-neon-yellow shrink-0">{pct}%</span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {error && <p className="text-[0.65rem] text-red-400 mt-2">{error}</p>}

      <p className="text-[0.62rem] text-ink-muted mt-3">
        {hasVoted
          ? `${totalVotes.toLocaleString()} ${L(locale, 'oy', 'votos', 'Stimmen', 'votes')}`
          : L(locale, 'Oy vermek için giriş yap', 'Inicia sesión para votar', 'Zum Abstimmen anmelden', 'Sign in to vote')}
      </p>
    </div>
  );
}
