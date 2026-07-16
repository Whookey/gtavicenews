import { createClient } from '@supabase/supabase-js';
import { newsPath } from '@/lib/paths';
import type { Locale } from '@/types';

function getSB() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

export default async function BreakingTicker({ locale }: { locale: Locale }) {
  const sb = getSB();
  if (!sb) return null;

  const { data } = await sb
    .from('articles')
    .select('slug, title')
    .eq('locale', locale)
    .eq('status', 'published')
    .order('published_at', { ascending: false })
    .limit(10);

  const items = data ?? [];
  if (items.length === 0) return null;

  const np = newsPath(locale);
  const label = locale === 'tr' ? 'SON DAKİKA' : locale === 'es' ? 'ÚLTIMA HORA' : locale === 'de' ? 'AKTUELL' : 'BREAKING';
  // Duplicate items so the marquee loops seamlessly.
  const looped = [...items, ...items];

  return (
    <div className="relative border-b border-white/8 bg-bg-deep/80 overflow-hidden">
      <div className="flex items-center">
        <span className="shrink-0 z-10 flex items-center gap-1.5 bg-neon-pink/90 text-bg-deep font-mono text-[0.65rem] font-bold tracking-widest uppercase px-3 py-2">
          <span className="live-dot" aria-hidden />
          {label}
        </span>
        <div className="ticker-track flex items-center gap-10 whitespace-nowrap py-2 px-6">
          {looped.map((a, i) => (
            <a
              key={`${a.slug}-${i}`}
              href={`/${locale}/${np}/${a.slug}`}
              className="text-xs text-ink-muted hover:text-neon-yellow transition-colors shrink-0"
            >
              {a.title}
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
