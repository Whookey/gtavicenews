import { NextResponse } from 'next/server';
import { searchArticles } from '@/lib/db/queries';
import { DEFAULT_LOCALE, isLocale } from '@/config/locales';
import { rateLimit, clientIp } from '@/lib/rate-limit';

/** Typeahead endpoint. Returns only what a suggestion row renders. */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get('q') ?? '').trim().slice(0, 100);
  const localeParam = searchParams.get('locale') ?? DEFAULT_LOCALE;
  const locale = isLocale(localeParam) ? localeParam : DEFAULT_LOCALE;
  const limit = Math.min(10, Math.max(1, Number(searchParams.get('limit') ?? 6)));

  if (q.length < 2) return NextResponse.json({ results: [] });

  // Typeahead fires per keystroke, so this is the easiest endpoint on the site
  // to turn into a database load generator.
  const { allowed } = rateLimit(`search:${clientIp(req)}`, 30, 60_000);
  if (!allowed) return NextResponse.json({ results: [] }, { status: 429 });

  try {
    const results = await searchArticles(locale, q, limit);
    return NextResponse.json(
      { results: results.map(r => ({ slug: r.slug, title: r.title })) },
      { headers: { 'cache-control': 'public, max-age=30, s-maxage=60' } },
    );
  } catch {
    return NextResponse.json({ results: [] }, { status: 500 });
  }
}
