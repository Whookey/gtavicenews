'use client';

import { useEffect, useState } from 'react';

interface Config {
  id?: string;
  is_active: boolean;
  daily_limit: number;
  auto_publish_min_confidence: number;
  auto_publish_source_quality: string;
  news_topics: string[];
  guide_topics: string[];
}

export default function PipelinePage() {
  const [config, setConfig] = useState<Config>({
    is_active: true,
    daily_limit: 2,
    auto_publish_min_confidence: 0.82,
    auto_publish_source_quality: 'high',
    news_topics: [],
    guide_topics: [],
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [newsTopic, setNewsTopic] = useState('');
  const [guideTopic, setGuideTopic] = useState('');

  useEffect(() => {
    fetch('/api/admin/config')
      .then(r => r.json())
      .then(d => { if (d.is_active !== undefined) setConfig(d); });
  }, []);

  async function handleSave() {
    setSaving(true);
    await fetch('/api/admin/config', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(config),
    });
    setSaved(true);
    setSaving(false);
    setTimeout(() => setSaved(false), 2000);
  }

  const set = (field: keyof Config, value: unknown) => setConfig(c => ({ ...c, [field]: value }));

  const inputClass = 'bg-bg border border-white/10 rounded-xl px-4 py-2.5 text-ink font-sans text-sm focus:outline-none focus:border-neon-cyan/50 transition-all';
  const labelClass = 'block font-mono text-xs text-ink-dim tracking-widest uppercase mb-1.5';

  return (
    <div className="max-w-2xl">
      <div className="mb-8">
        <h1 className="font-display text-3xl tracking-widest neon-text-yellow">PİPELINE AYARLARI</h1>
        <p className="font-mono text-xs text-ink-dim mt-1">AI araştırma ve otomatik yayın konfigürasyonu</p>
      </div>

      <div className="space-y-6">
        {/* Active toggle */}
        <div className="glass rounded-xl border border-white/8 p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-display text-sm tracking-widest text-ink">Pipeline Aktif</p>
              <p className="font-mono text-xs text-ink-dim mt-1">Kapalıysa günlük çalışma atlanır</p>
            </div>
            <button
              onClick={() => set('is_active', !config.is_active)}
              className={`w-12 h-6 rounded-full transition-all relative ${config.is_active ? 'bg-neon-cyan' : 'bg-white/10'}`}
            >
              <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-bg-deep transition-all ${config.is_active ? 'left-6' : 'left-0.5'}`} />
            </button>
          </div>
        </div>

        {/* Limits */}
        <div className="glass rounded-xl border border-white/8 p-5 space-y-4">
          <h3 className="font-display text-sm tracking-widest text-neon-yellow">Limitler & Eşikler</h3>

          <div>
            <label className={labelClass}>Günlük Çalışma Limiti (API maliyeti kontrolü)</label>
            <input
              type="number" min="1" max="10"
              value={config.daily_limit}
              onChange={e => set('daily_limit', parseInt(e.target.value))}
              className={inputClass + ' w-24'}
            />
          </div>

          <div>
            <label className={labelClass}>
              Otomatik Yayın Min. Güven Skoru ({Math.round(config.auto_publish_min_confidence * 100)}%)
            </label>
            <input
              type="range" min="50" max="99" step="1"
              value={Math.round(config.auto_publish_min_confidence * 100)}
              onChange={e => set('auto_publish_min_confidence', parseInt(e.target.value) / 100)}
              className="w-full accent-neon-cyan"
            />
            <div className="flex justify-between font-mono text-[0.6rem] text-ink-dim mt-1">
              <span>50% (daha çok yayın)</span>
              <span>99% (daha az yayın)</span>
            </div>
          </div>

          <div>
            <label className={labelClass}>Min. Kaynak Kalitesi (otomatik yayın için)</label>
            <select
              value={config.auto_publish_source_quality}
              onChange={e => set('auto_publish_source_quality', e.target.value)}
              className={inputClass + ' w-full'}
            >
              <option value="high">Yüksek (yalnızca Rockstar / büyük yayın organları)</option>
              <option value="medium">Orta (bilinen oyun siteleri)</option>
              <option value="low">Düşük (tüm kaynaklar — önerilmez)</option>
            </select>
          </div>
        </div>

        {/* News topics */}
        <div className="glass rounded-xl border border-white/8 p-5 space-y-3">
          <h3 className="font-display text-sm tracking-widest text-neon-yellow">Haber Konuları</h3>
          <p className="font-mono text-xs text-ink-dim">Pipeline her çalışmada bu konuları döngüsel olarak araştırır</p>

          <div className="space-y-2">
            {config.news_topics.map((topic, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="text"
                  value={topic}
                  onChange={e => {
                    const updated = [...config.news_topics];
                    updated[idx] = e.target.value;
                    set('news_topics', updated);
                  }}
                  className={inputClass + ' flex-1'}
                />
                <button
                  onClick={() => set('news_topics', config.news_topics.filter((_, i) => i !== idx))}
                  className="text-red-400 hover:text-red-300 font-mono text-sm px-2 transition-colors"
                >✕</button>
              </div>
            ))}
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={newsTopic}
              onChange={e => setNewsTopic(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' && newsTopic.trim()) {
                  set('news_topics', [...config.news_topics, newsTopic.trim()]);
                  setNewsTopic('');
                }
              }}
              className={inputClass + ' flex-1'}
              placeholder="Yeni konu ekle..."
            />
            <button
              onClick={() => {
                if (newsTopic.trim()) {
                  set('news_topics', [...config.news_topics, newsTopic.trim()]);
                  setNewsTopic('');
                }
              }}
              className="px-4 py-2 rounded-xl border border-neon-cyan/30 text-neon-cyan font-mono text-xs hover:bg-neon-cyan/5 transition-all"
            >+ Ekle</button>
          </div>
        </div>

        {/* Guide topics */}
        <div className="glass rounded-xl border border-white/8 p-5 space-y-3">
          <h3 className="font-display text-sm tracking-widest text-neon-pink">Rehber Konuları</h3>

          <div className="space-y-2">
            {config.guide_topics.map((topic, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="text"
                  value={topic}
                  onChange={e => {
                    const updated = [...config.guide_topics];
                    updated[idx] = e.target.value;
                    set('guide_topics', updated);
                  }}
                  className={inputClass + ' flex-1'}
                />
                <button
                  onClick={() => set('guide_topics', config.guide_topics.filter((_, i) => i !== idx))}
                  className="text-red-400 hover:text-red-300 font-mono text-sm px-2 transition-colors"
                >✕</button>
              </div>
            ))}
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={guideTopic}
              onChange={e => setGuideTopic(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' && guideTopic.trim()) {
                  set('guide_topics', [...config.guide_topics, guideTopic.trim()]);
                  setGuideTopic('');
                }
              }}
              className={inputClass + ' flex-1'}
              placeholder="Rehber konusu ekle..."
            />
            <button
              onClick={() => {
                if (guideTopic.trim()) {
                  set('guide_topics', [...config.guide_topics, guideTopic.trim()]);
                  setGuideTopic('');
                }
              }}
              className="px-4 py-2 rounded-xl border border-neon-pink/30 text-neon-pink font-mono text-xs hover:bg-neon-pink/5 transition-all"
            >+ Ekle</button>
          </div>
        </div>

        {/* Save */}
        <button
          onClick={handleSave}
          disabled={saving}
          className="btn-neon w-full justify-center disabled:opacity-50"
        >
          {saved ? '✓ Kaydedildi!' : saving ? 'Kaydediliyor...' : 'Ayarları Kaydet'}
        </button>
      </div>
    </div>
  );
}
