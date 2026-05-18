'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import ArticleEditor from '@/components/admin/ArticleEditor';
import type { ArticleFormData } from '@/components/admin/ArticleEditor';

export default function EditArticlePage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [initial, setInitial] = useState<Partial<ArticleFormData> | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetch(`/api/admin/articles/${id}`)
      .then(r => r.json())
      .then(data => {
        setInitial({
          locale: data.locale,
          slug: data.slug,
          title: data.title,
          summary: data.summary,
          body_html: data.body_html,
          category: data.category,
          tags: data.tags ?? [],
          trust_label: data.trust_label,
          cover_url: data.cover_url ?? '',
          cover_alt: data.cover_alt ?? '',
          author_name: data.author_name,
          sources: (data.article_sources ?? []).sort((a: { sort_order: number }, b: { sort_order: number }) => a.sort_order - b.sort_order).map((s: { source_name: string; source_url: string; source_date?: string }) => ({
            source_name: s.source_name,
            source_url: s.source_url,
            source_date: s.source_date ?? '',
          })),
          status: data.status,
        });
        setLoading(false);
      });
  }, [id]);

  async function handleSave(data: ArticleFormData) {
    const res = await fetch(`/api/admin/articles/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error ?? 'Güncelleme başarısız');
    }
    router.push('/admin/articles');
  }

  async function handleDelete() {
    if (!confirm('Bu makaleyi silmek istediğinize emin misiniz?')) return;
    setDeleting(true);
    await fetch(`/api/admin/articles/${id}`, { method: 'DELETE' });
    router.push('/admin/articles');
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
          <a href="/admin/articles" className="font-mono text-xs text-ink-dim hover:text-neon-yellow transition-colors mb-1 block">← Haberler</a>
          <h1 className="font-display text-3xl tracking-widest neon-text-yellow">HABER DÜZENLE</h1>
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
        <ArticleEditor
          initial={initial}
          onSave={handleSave}
          onCancel={() => router.back()}
          saveLabel="Güncelle"
        />
      )}
    </div>
  );
}
