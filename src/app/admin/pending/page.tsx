'use client';

import { useEffect, useState } from 'react';
import { TrustBadge } from '@/components/ui/TrustBadge';
import type { TrustLabel } from '@/types';
import { formatDate } from '@/lib/utils';

interface PendingArticle {
  id: string;
  locale: string;
  title: string;
  summary: string;
  category: string;
  trust_label: TrustLabel;
  confidence_score: number;
  source_quality: string;
  created_at: string;
  cover_url?: string;
}

export default function PendingPage() {
  const [articles, setArticles] = useState<PendingArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState<string | null>(null);

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    const res = await fetch('/api/admin/articles?status=pending&limit=50');
    const data = await res.json();
    setArticles(data.articles ?? []);
    setLoading(false);
  }

  async function action(id: string, act: 'approve' | 'reject') {
    setActionId(id);
    await fetch(`/api/admin/articles/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: act }),
    });
    setArticles(prev => prev.filter(a => a.id !== id));
    setActionId(null);
  }

  const LOCALE_FLAGS: Record<string, string> = { tr: '🇹🇷', es: '🇪🇸', de: '🇩🇪' };
  const QUALITY_COLORS: Record<string, string> = {
    high: 'text-neon-cyan', medium: 'text-neon-yellow', low: 'text-orange-400',
  };

  return (
    <div className="max-w-5xl">
      <div className="mb-8">
        <h1 className="font-display text-3xl tracking-widest neon-text-yellow">İNCELEME KUYRUĞU</h1>
        <p className="font-mono text-xs text-ink-dim mt-1">
          Düşük güven puanı veya söylenti olarak sınıflandırılan AI haberleri
        </p>
      </div>

      {loading ? (
        <div className="glass rounded-xl border border-white/8 p-12 text-center">
          <p className="font-mono text-xs text-ink-dim animate-pulse">Yükleniyor...</p>
        </div>
      ) : articles.length === 0 ? (
        <div className="glass rounded-xl border border-white/8 p-12 text-center">
          <p className="text-4xl mb-4">✅</p>
          <p className="font-display text-xl tracking-widest text-ink-muted">Kuyruk boş</p>
          <p className="font-mono text-xs text-ink-dim mt-2">İnceleme bekleyen makale yok.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {articles.map(article => (
            <div key={article.id} className="glass rounded-xl border border-white/8 p-5">
              <div className="flex items-start gap-4">
                {/* Cover thumbnail */}
                {article.cover_url && (
                  <img
                    src={article.cover_url}
                    alt={article.title}
                    className="w-24 h-16 object-cover rounded-lg shrink-0 border border-white/8"
                    onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
                  />
                )}

                <div className="flex-1 min-w-0">
                  {/* Badges row */}
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <span className="text-base">{LOCALE_FLAGS[article.locale] ?? '🌐'}</span>
                    <TrustBadge label={article.trust_label} compact />
                    <span className={`font-mono text-[0.6rem] tracking-widest uppercase ${QUALITY_COLORS[article.source_quality] ?? 'text-ink-dim'}`}>
                      {article.source_quality} quality
                    </span>
                    <span className="font-mono text-[0.6rem] text-ink-dim">
                      {Math.round((article.confidence_score ?? 0) * 100)}% confidence
                    </span>
                  </div>

                  <h3 className="font-display text-lg tracking-wide text-ink mb-1 leading-tight">
                    {article.title}
                  </h3>
                  <p className="text-ink-muted text-sm line-clamp-2 mb-3">{article.summary}</p>

                  <div className="flex flex-wrap items-center gap-3">
                    <time className="font-mono text-xs text-ink-dim">
                      {formatDate(article.created_at, 'tr', 'dd MMM yyyy HH:mm')}
                    </time>
                    <span className="font-mono text-xs text-ink-dim">{article.category}</span>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-wrap gap-3 mt-4 pt-4 border-t border-white/8">
                <button
                  onClick={() => action(article.id, 'approve')}
                  disabled={actionId === article.id}
                  className="px-4 py-2 rounded-xl bg-neon-cyan/10 border border-neon-cyan/30 text-neon-cyan font-mono text-xs tracking-widest uppercase hover:bg-neon-cyan/20 transition-all disabled:opacity-50"
                >
                  ✓ Onayla & Yayınla
                </button>
                <a
                  href={`/admin/articles/${article.id}`}
                  className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-ink-muted font-mono text-xs tracking-widest uppercase hover:text-ink transition-all"
                >
                  ✎ Düzenle
                </a>
                <button
                  onClick={() => action(article.id, 'reject')}
                  disabled={actionId === article.id}
                  className="px-4 py-2 rounded-xl bg-red-500/5 border border-red-500/20 text-red-400 font-mono text-xs tracking-widest uppercase hover:bg-red-500/10 transition-all disabled:opacity-50"
                >
                  ✗ Reddet
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
