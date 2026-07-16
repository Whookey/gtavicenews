import { createClient } from '@supabase/supabase-js';
import { newsPath } from '@/lib/paths';
import type { Locale } from '@/types';

function getSB() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

function label(locale: Locale) {
  return locale === 'tr' ? 'Trend Konular' : locale === 'es' ? 'Temas Populares' : locale === 'de' ? 'Trendthemen' : 'Trending Topics';
}

export default async function TrendingTopics({ locale }: { locale: Locale }) {
  const sb = getSB();
  if (!sb) return null;

  const { data } = await sb
    .from('articles')
    .select('tags')
    .eq('locale', locale)
    .eq('status', 'published')
    .order('published_at', { ascending: false })
    .limit(40);

  const freq: Record<string, number> = {};
  for (const row of data ?? []) {
    for (const tag of (row.tags as string[] | null) ?? []) {
      const clean = tag.trim().toLowerCase();
      if (!clean) continue;
      freq[clean] = (freq[clean] ?? 0) + 1;
    }
  }

  const topTags = Object.entries(freq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([tag]) => tag);

  if (topTags.length === 0) return null;

  const np = newsPath(locale);

  return (
    <div className="glass rounded-2xl border border-white/8 p-5">
      <div className="flex items-center gap-2 mb-3">
        <span className="text-lg" aria-hidden>📈</span>
        <span className="font-mono text-[0.62rem] tracking-[0.3em] uppercase text-neon-cyan">{label(locale)}</span>
      </div>
      <div className="flex flex-wrap gap-2">
        {topTags.map(tag => (
          <a
            key={tag}
            href={`/${locale}/${np}?tag=${encodeURIComponent(tag)}`}
            className="px-3 py-1.5 rounded-full text-xs font-mono text-ink-muted border border-white/10 hover:border-neon-cyan/40 hover:text-neon-cyan transition-all"
          >
            #{tag}
          </a>
        ))}
      </div>
    </div>
  );
}
