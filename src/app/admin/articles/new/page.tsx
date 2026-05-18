'use client';

import { useRouter } from 'next/navigation';
import ArticleEditor from '@/components/admin/ArticleEditor';
import type { ArticleFormData } from '@/components/admin/ArticleEditor';

export default function NewArticlePage() {
  const router = useRouter();

  async function handleSave(data: ArticleFormData) {
    const res = await fetch('/api/admin/articles', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...data,
        published_at: data.status === 'published' ? new Date().toISOString() : null,
        review_status: 'published',
        is_ai_generated: false,
      }),
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error ?? 'Kaydetme başarısız');
    }

    router.push('/admin/articles');
  }

  return (
    <div className="max-w-6xl">
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-1">
          <a href="/admin/articles" className="font-mono text-xs text-ink-dim hover:text-neon-yellow transition-colors">← Haberler</a>
        </div>
        <h1 className="font-display text-3xl tracking-widest neon-text-yellow">YENİ HABER</h1>
      </div>

      <ArticleEditor
        onSave={handleSave}
        onCancel={() => router.back()}
        saveLabel="Yayınla"
      />
    </div>
  );
}
