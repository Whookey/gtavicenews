'use client';

import { useEffect, useState } from 'react';
import { TrustBadge } from '@/components/ui/TrustBadge';
import { formatDate } from '@/lib/utils';
import type { TrustLabel } from '@/types';

interface Article {
  id: string;
  locale: string;
  title: string;
  category: string;
  trust_label: TrustLabel;
  review_status: string;
  is_ai_generated: boolean;
  confidence_score?: number;
  published_at?: string;
  created_at: string;
  cover_url?: string;
  game_key?: string;
}

const LOCALE_FLAGS: Record<string, string> = { tr: '🇹🇷', es: '🇪🇸', de: '🇩🇪', en: '🇺🇸' };

const GAME_LABELS: Record<string, string> = {
  all:        '🎮 Tüm Oyunlar',
  gta6:       '🔥 GTA VI',
  gta_online: '🌐 GTA Online',
  gta5:       '⭐ GTA V',
  gta4:       '🗽 GTA IV',
  gta_sa:     '🏙️ San Andreas',
  gta_vc:     '🌴 Vice City',
  gta3:       '🏛️ GTA III',
  gta_series: '📚 Seri Genel',
};

const STATUS_COLORS: Record<string, string> = {
  published: 'text-neon-cyan border-neon-cyan/30',
  pending:   'text-orange-400 border-orange-500/30',
  rejected:  'text-red-400 border-red-500/30',
};

export default function ArticlesPage() {
  const [articles, setArticles]   = useState<Article[]>([]);
  const [total, setTotal]         = useState(0);
  const [loading, setLoading]     = useState(true);
  const [filter, setFilter]       = useState('all');
  const [locale, setLocale]       = useState('all');
  const [gameKey, setGameKey]     = useState('all');

  useEffect(() => { load(); }, [filter, locale, gameKey]);

  async function load() {
    setLoading(true);
    const params = new URLSearchParams({ limit: '50' });
    if (filter !== 'all')  params.set('status', filter);
    if (locale !== 'all')  params.set('locale', locale);
    if (gameKey !== 'all') params.set('game_key', gameKey);
    const res  = await fetch(`/api/admin/articles?${params}`);
    const data = await res.json();
    setArticles(data.articles ?? []);
    setTotal(data.total ?? 0);
    setLoading(false);
  }

  return (
    <div className="max-w-5xl">
      <div className="mb-8 flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="font-display text-3xl tracking-widests neon-text-yellow">HABERLER</h1>
          <p className="font-mono text-xs text-ink-dim mt-1">{total} makale toplam</p>
        </div>
        <a href="/admin/articles/new" className="btn-neon text-sm">+ Yeni Haber</a>
      </div>

      {/* Game filter */}
      <div className="mb-4">
        <p className="font-mono text-[0.6rem] uppercase tracking-widest text-ink-dim mb-2">Oyun Filtresi</p>
        <div className="flex flex-wrap gap-2">
          {Object.entries(GAME_LABELS).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setGameKey(key)}
              className={`px-3 py-1.5 rounded-lg font-mono text-xs tracking-widest border transition-all ${
                gameKey === key
                  ? 'border-neon-pink/40 text-neon-pink bg-neon-pink/5'
                  : 'border-white/10 text-ink-dim hover:text-ink'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Status + Locale filters */}
      <div className="flex flex-wrap gap-3 mb-6">
        {['all', 'published', 'pending', 'rejected'].map(s => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`px-3 py-1.5 rounded-lg font-mono text-xs tracking-widest uppercase border transition-all ${
              filter === s
                ? 'border-neon-cyan/40 text-neon-cyan bg-neon-cyan/5'
                : 'border-white/10 text-ink-dim hover:text-ink'
            }`}
          >
            {s === 'all' ? 'Tümü' : s}
          </button>
        ))}
        <div className="w-px bg-white/10" />
        {['all', 'tr', 'es', 'de', 'en'].map(l => (
          <button
            key={l}
            onClick={() => setLocale(l)}
            className={`px-3 py-1.5 rounded-lg font-mono text-xs tracking-widest uppercase border transition-all ${
              locale === l
                ? 'border-neon-yellow/40 text-neon-yellow bg-neon-yellow/5'
                : 'border-white/10 text-ink-dim hover:text-ink'
            }`}
          >
            {l === 'all' ? 'Tüm Diller' : (LOCALE_FLAGS[l] ?? l) + ' ' + l.toUpperCase()}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="glass rounded-xl border border-white/8 p-12 text-center">
          <p className="font-mono text-xs text-ink-dim animate-pulse">Yükleniyor...</p>
        </div>
      ) : articles.length === 0 ? (
        <div className="glass rounded-xl border border-white/8 p-12 text-center">
          <p className="font-mono text-xs text-ink-dim">Makale bulunamadı.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {articles.map(article => (
            <a
              key={article.id}
              href={`/admin/articles/${article.id}`}
              className="flex items-center gap-4 p-4 glass rounded-xl border border-white/8 hover:border-neon-cyan/20 transition-all group"
            >
              {article.cover_url && (
                <img
                  src={article.cover_url}
                  alt=""
                  className="w-16 h-11 object-cover rounded-lg shrink-0 border border-white/8"
                  onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
                />
              )}
              <span className="text-lg shrink-0">{LOCALE_FLAGS[article.locale] ?? '🌐'}</span>

              <div className="flex-1 min-w-0">
                <p className="font-display text-sm tracking-wide text-ink group-hover:neon-text-yellow transition-colors truncate">
                  {article.title}
                </p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="font-mono text-[0.6rem] text-ink-dim">{article.category}</span>
                  {article.game_key && article.game_key !== 'gta6' && (
                    <span className="font-mono text-[0.6rem] text-neon-pink/70">
                      {GAME_LABELS[article.game_key]?.split(' ').slice(1).join(' ') ?? article.game_key}
                    </span>
                  )}
                  {article.is_ai_generated && <span className="font-mono text-[0.6rem] text-neon-cyan/60">AI</span>}
                  {article.confidence_score != null && (
                    <span className="font-mono text-[0.6rem] text-ink-dim">{Math.round(article.confidence_score * 100)}%</span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <TrustBadge label={article.trust_label} compact />
                <span className={`font-mono text-[0.6rem] px-2 py-0.5 rounded-full border ${STATUS_COLORS[article.review_status] ?? 'text-ink-dim border-white/10'}`}>
                  {article.review_status}
                </span>
                <time className="font-mono text-[0.6rem] text-ink-dim hidden sm:block">
                  {formatDate(article.created_at, 'tr', 'dd.MM.yyyy')}
                </time>
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
