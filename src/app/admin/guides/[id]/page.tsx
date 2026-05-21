'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import GuideEditor from '@/components/admin/GuideEditor';
import type { GuideFormData } from '@/components/admin/GuideEditor';

export default function EditGuidePage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [initial, setInitial]   = useState<Partial<GuideFormData> | null>(null);
  const [loading, setLoading]   = useState(true);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetch(`/api/admin/guides/${id}`)
      .then(r => r.json())
      .then(data => {
        setInitial({
          locale:     data.locale,
          slug:       data.slug,
          title:      data.title,
          summary:    data.summary,
          body_html:  data.body_html,
          category:   data.category,
          game_tag:   data.game_tag,
          difficulty: data.difficulty,
          cover_url:  data.cover_url ?? '',
          cover_alt:  data.cover_alt ?? '',
          game_key:   data.game_key ?? 'gta6',
          status:     data.status,
        });
        setLoading(false);
      });
  }, [id]);

  async function handleSave(data: GuideFormData) {
    const res = await fetch(`/api/admin/guides/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error ?? 'Güncelleme başarısız');
    }
    router.push('/admin/guides');
  }

  async function handleDelete() {
    if (!confirm('Bu rehberi silmek istediğinize emin misiniz?')) return;
    setDeleting(true);
    await fetch(`/api/admin/guides/${id}`, { method: 'DELETE' });
    router.push('/admin/guides');
  }

  if (loading) return (
    <div className="p-12 text-center">
      <p className="font-mono text-xs text-ink-dim animate-pulse">Yükleniyor...</p>
    </div>
  );

  return (
    <div className="max-w-6xl">
      <div className="mb-8 flex items-center justify-between flex-wrap gap-4">
        <div>
          <a href="/admin/guides" className="font-mono text-xs text-ink-dim hover:text-neon-yellow transition-colors mb-1 block">← Rehberler</a>
          <h1 className="font-display text-3xl tracking-widest neon-text-yellow">REHBER DÜZENLE</h1>
        </div>
        <button
          onClick={handleDelete}
          disabled={deleting}
          className="px-4 py-2 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 font-mono text-xs tracking-widest uppercase hover:bg-red-500/15 transition-all disabled:opacity-50"
        >
          {deleting ? 'Siliniyor...' : '✗ Sil'}
        </button>
      </div>
      {initial && (
        <GuideEditor initial={initial} onSave={handleSave} onCancel={() => router.back()} saveLabel="Güncelle" />
      )}
    </div>
  );
}
