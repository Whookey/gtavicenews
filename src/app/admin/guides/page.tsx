'use client';

import { useEffect, useState } from 'react';
import { formatDate } from '@/lib/utils';

interface Guide {
  id: string;
  locale: string;
  title: string;
  category: string;
  game_tag: string;
  difficulty: string;
  status: string;
  created_at: string;
  cover_url?: string;
  game_key?: string;
}

const LOCALE_FLAGS: Record<string, string> = { tr: '🇹🇷', es: '🇪🇸', de: '🇩🇪', en: '🇺🇸' };
const GAME_TAGS: Record<string, string> = {
  gta_vi: '🔥 GTA VI', gta_v: '⭐ GTA V', gta_iv: '🗽 GTA IV',
  san_andreas: '🏙️ SA', vice_city: '🌴 VC', gta_iii: '🏛️ GTA III', other: '◈ Diğer',
};
const DIFF_COLORS: Record<string, string> = {
  beginner: 'text-emerald-400', intermediate: 'text-neon-yellow', advanced: 'text-red-400',
};

export default function GuidesAdminPage() {
  const [guides, setGuides]   = useState<Guide[]>([]);
  const [total, setTotal]     = useState(0);
  const [loading, setLoading] = useState(true);
  const [game, setGame]       = useState('all');

  useEffect(() => { load(); }, [game]);

  async function load() {
    setLoading(true);
    const params = new URLSearchParams({ limit: '50' });
    if (game !== 'all') params.set('game', game);
    const res  = await fetch(`/api/admin/guides?${params}`);
    const data = await res.json();
    setGuides(data.guides ?? []);
    setTotal(data.total ?? 0);
    setLoading(false);
  }

  return (
    <div className="max-w-5xl">
      <div className="mb-8 flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="font-display text-3xl tracking-widests neon-text-yellow">REHBERLER</h1>
          <p className="font-mono text-xs text-ink-dim mt-1">{total} rehber toplam</p>
        </div>
        <a href="/admin/guides/new" className="btn-neon text-sm">+ Yeni Rehber</a>
      </div>

      {/* Game filter */}
      <div className="flex flex-wrap gap-2 mb-6">
        {[['all', '🎮 Tümü'], ...Object.entries(GAME_TAGS)].map(([key, label]) => (
          <button
            key={key}
            onClick={() => setGame(key)}
            className={`px-3 py-1.5 rounded-lg font-mono text-xs tracking-widest border transition-all ${
              game === key
                ? 'border-neon-pink/40 text-neon-pink bg-neon-pink/5'
                : 'border-white/10 text-ink-dim hover:text-ink'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="glass rounded-xl border border-white/8 p-12 text-center">
          <p className="font-mono text-xs text-ink-dim animate-pulse">Yükleniyor...</p>
        </div>
      ) : guides.length === 0 ? (
        <div className="glass rounded-xl border border-white/8 p-12 text-center">
          <p className="font-mono text-xs text-ink-dim">Rehber bulunamadı.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {guides.map(guide => (
            <a
              key={guide.id}
              href={`/admin/guides/${guide.id}`}
              className="flex items-center gap-4 p-4 glass rounded-xl border border-white/8 hover:border-neon-cyan/20 transition-all group"
            >
              {guide.cover_url && (
                <img src={guide.cover_url} alt="" className="w-16 h-11 object-cover rounded-lg shrink-0 border border-white/8" onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
              )}
              <span className="text-lg shrink-0">{LOCALE_FLAGS[guide.locale] ?? '🌐'}</span>
              <div className="flex-1 min-w-0">
                <p className="font-display text-sm tracking-wide text-ink group-hover:neon-text-yellow transition-colors truncate">
                  {guide.title}
                </p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="font-mono text-[0.6rem] text-ink-dim">{GAME_TAGS[guide.game_tag] ?? guide.game_tag}</span>
                  <span className={`font-mono text-[0.6rem] ${DIFF_COLORS[guide.difficulty] ?? 'text-ink-dim'}`}>{guide.difficulty}</span>
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className={`font-mono text-[0.6rem] px-2 py-0.5 rounded-full border ${
                  guide.status === 'published' ? 'text-neon-cyan border-neon-cyan/30' : 'text-orange-400 border-orange-500/30'
                }`}>{guide.status}</span>
                <time className="font-mono text-[0.6rem] text-ink-dim hidden sm:block">
                  {formatDate(guide.created_at, 'tr', 'dd.MM.yyyy')}
                </time>
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
