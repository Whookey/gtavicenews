'use client';

import { useRouter } from 'next/navigation';
import GuideEditor from '@/components/admin/GuideEditor';
import type { GuideFormData } from '@/components/admin/GuideEditor';

export default function NewGuidePage() {
  const router = useRouter();

  async function handleSave(data: GuideFormData) {
    const res = await fetch('/api/admin/guides', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...data, status: 'published' }),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error ?? 'Kayıt başarısız');
    }
    router.push('/admin/guides');
  }

  return (
    <div className="max-w-6xl">
      <div className="mb-8">
        <a href="/admin/guides" className="font-mono text-xs text-ink-dim hover:text-neon-yellow transition-colors mb-1 block">← Rehberler</a>
        <h1 className="font-display text-3xl tracking-widest neon-text-yellow">YENİ REHBER</h1>
      </div>
      <GuideEditor onSave={handleSave} onCancel={() => router.back()} saveLabel="Yayınla" />
    </div>
  );
}
