'use client';

import { useEffect, useState } from 'react';

interface PipelineRun {
  id: string;
  status: string;
  topics_searched: string[];
  auto_published: number;
  sent_to_review: number;
  input_tokens: number;
  output_tokens: number;
  error_message?: string;
  started_at: string;
  completed_at?: string;
}

interface Stats {
  total: number;
  published: number;
  pending: number;
}

export default function AdminDashboard() {
  const [runs, setRuns] = useState<PipelineRun[]>([]);
  const [stats, setStats] = useState<Stats>({ total: 0, published: 0, pending: 0 });
  const [todayCount, setTodayCount] = useState(0);
  const [dailyLimit, setDailyLimit] = useState(2);
  const [running, setRunning] = useState(false);
  const [runResult, setRunResult] = useState<string>('');

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    const [runsRes, allRes, pendingRes] = await Promise.all([
      fetch('/api/pipeline/run').then(r => r.json()),
      fetch('/api/admin/articles?status=all&limit=1').then(r => r.json()),
      fetch('/api/admin/articles?status=pending&limit=1').then(r => r.json()),
    ]);

    setRuns(runsRes.runs ?? []);
    setTodayCount(runsRes.todayCount ?? 0);
    setDailyLimit(runsRes.config?.daily_limit ?? 2);
    setStats({
      total: allRes.total ?? 0,
      published: (allRes.total ?? 0) - (pendingRes.total ?? 0),
      pending: pendingRes.total ?? 0,
    });
  }

  async function triggerRun() {
    setRunning(true);
    setRunResult('');
    try {
      const secret = process.env.NEXT_PUBLIC_CRON_SECRET ?? '';
      const res = await fetch('/api/pipeline/run', {
        method: 'POST',
        headers: { Authorization: `Bearer ${secret}` },
      });
      const data = await res.json();
      if (res.ok) {
        setRunResult(`✅ Tamamlandı: ${data.articlesFound} makale bulundu, ${data.autoPublished} otomatik yayınlandı, ${data.sentToReview} incelemeye gönderildi`);
      } else {
        setRunResult(`❌ Hata: ${data.error}`);
      }
      loadData();
    } catch (e) {
      setRunResult(`❌ ${(e as Error).message}`);
    }
    setRunning(false);
  }

  const statCards = [
    { label: 'Toplam Haber', value: stats.total, color: 'text-neon-cyan' },
    { label: 'Yayınlanan', value: stats.published, color: 'text-neon-yellow' },
    { label: 'İnceleme Bekliyor', value: stats.pending, color: 'text-orange-400' },
    { label: 'Bugünkü Run', value: `${todayCount}/${dailyLimit}`, color: 'text-neon-pink' },
  ];

  return (
    <div className="max-w-5xl">
      <div className="mb-8 flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="font-display text-3xl tracking-widest neon-text-yellow">DASHBOARD</h1>
          <p className="font-mono text-xs text-ink-dim mt-1 tracking-widest">GTAViceNews Admin Panel</p>
        </div>

        <button
          onClick={triggerRun}
          disabled={running || todayCount >= dailyLimit}
          className="btn-neon text-sm disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {running ? '⟳ Çalışıyor...' : '⟳ Pipeline Çalıştır'}
        </button>
      </div>

      {runResult && (
        <div className={`mb-6 p-4 rounded-xl font-mono text-sm border ${runResult.startsWith('✅') ? 'bg-neon-cyan/5 border-neon-cyan/20 text-neon-cyan' : 'bg-red-500/10 border-red-500/20 text-red-400'}`}>
          {runResult}
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {statCards.map(card => (
          <div key={card.label} className="glass rounded-xl border border-white/8 p-5">
            <p className="font-mono text-xs text-ink-dim tracking-widest uppercase mb-2">{card.label}</p>
            <p className={`font-display text-3xl tracking-wide ${card.color}`}>{card.value}</p>
          </div>
        ))}
      </div>

      {/* Recent pipeline runs */}
      <div>
        <h2 className="font-display text-lg tracking-widest text-ink mb-4">Son Pipeline Çalışmaları</h2>
        {runs.length === 0 ? (
          <div className="glass rounded-xl border border-white/8 p-8 text-center">
            <p className="font-mono text-xs text-ink-dim">Henüz çalıştırma yok. Pipeline'ı başlatmak için butona tıkla.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {runs.map(run => (
              <div key={run.id} className="glass rounded-xl border border-white/8 p-4 flex flex-wrap items-center gap-4">
                <span className={`font-mono text-xs px-2 py-1 rounded-full border ${
                  run.status === 'completed' ? 'text-neon-cyan border-neon-cyan/30 bg-neon-cyan/5' :
                  run.status === 'running' ? 'text-neon-yellow border-neon-yellow/30 bg-neon-yellow/5' :
                  'text-red-400 border-red-500/30 bg-red-500/5'
                }`}>
                  {run.status}
                </span>
                <span className="font-mono text-xs text-ink-muted flex-1 truncate">
                  {run.topics_searched?.[0] ?? '—'}
                </span>
                <span className="font-mono text-xs text-ink-dim">
                  ✅ {run.auto_published} yayın &nbsp; 🔍 {run.sent_to_review} inceleme
                </span>
                <span className="font-mono text-xs text-ink-dim">
                  {(run.input_tokens + run.output_tokens).toLocaleString()} token
                </span>
                <time className="font-mono text-xs text-ink-dim">
                  {new Date(run.started_at).toLocaleString('tr-TR')}
                </time>
                {run.error_message && (
                  <span className="w-full font-mono text-xs text-red-400 truncate">{run.error_message}</span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
