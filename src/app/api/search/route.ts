import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { newsPath, guidesPath, theoriesPath, forumPath } from '@/lib/paths';
import type { Locale } from '@/types';

function getSB() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

export interface SearchResult {
  type: 'news' | 'guide' | 'theory' | 'forum';
  title: string;
  summary: string;
  url: string;
  cover_url: string | null;
  meta?: string;
}

const PER_TYPE_LIMIT = 5;

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get('q') ?? '').trim();
  const locale = (searchParams.get('locale') ?? 'en') as Locale;

  if (q.length < 2) {
    return NextResponse.json({ results: [] satisfies SearchResult[] });
  }

  const sb = getSB();
  if (!sb) return NextResponse.json({ results: [] });

  const pattern = `%${q.replace(/[%_]/g, '')}%`;
  const nPath = newsPath(locale);
  const gPath = guidesPath(locale);
  const thPath = theoriesPath(locale);
  const fPath = forumPath(locale);

  const [articlesRes, guidesRes, theoriesRes, threadsRes] = await Promise.all([
    sb.from('articles')
      .select('slug, title, summary, cover_url')
      .eq('locale', locale).eq('status', 'published')
      .or(`title.ilike.${pattern},summary.ilike.${pattern}`)
      .order('published_at', { ascending: false })
      .limit(PER_TYPE_LIMIT),
    sb.from('guides')
      .select('slug, title, summary, cover_url')
      .eq('locale', locale).eq('status', 'published')
      .or(`title.ilike.${pattern},summary.ilike.${pattern}`)
      .order('published_at', { ascending: false })
      .limit(PER_TYPE_LIMIT),
    sb.from('theories')
      .select('id, title, summary, cover_url')
      .eq('locale', locale).eq('status', 'published')
      .or(`title.ilike.${pattern},summary.ilike.${pattern}`)
      .order('created_at', { ascending: false })
      .limit(PER_TYPE_LIMIT),
    sb.from('forum_threads')
      .select('id, title, body_html, category:forum_categories(slug)')
      .eq('locale', locale).eq('status', 'published').eq('is_shadow_banned', false)
      .ilike('title', pattern)
      .order('created_at', { ascending: false })
      .limit(PER_TYPE_LIMIT),
  ]);

  const results: SearchResult[] = [
    ...(articlesRes.data ?? []).map((a: Record<string, string>): SearchResult => ({
      type: 'news',
      title: a.title,
      summary: a.summary,
      url: `/${locale}/${nPath}/${a.slug}`,
      cover_url: a.cover_url ?? null,
    })),
    ...(guidesRes.data ?? []).map((g: Record<string, string>): SearchResult => ({
      type: 'guide',
      title: g.title,
      summary: g.summary,
      url: `/${locale}/${gPath}/${g.slug}`,
      cover_url: g.cover_url ?? null,
    })),
    ...(theoriesRes.data ?? []).map((t: Record<string, string>): SearchResult => ({
      type: 'theory',
      title: t.title,
      summary: t.summary,
      url: `/${locale}/${thPath}/${t.id}`,
      cover_url: t.cover_url ?? null,
    })),
    ...(threadsRes.data ?? []).map((th: Record<string, unknown>): SearchResult => {
      const category = th.category as { slug: string } | null;
      const catSlug = category?.slug ?? 'general';
      const bodyText = String(th.body_html ?? '').replace(/<[^>]+>/g, ' ').trim();
      return {
        type: 'forum',
        title: th.title as string,
        summary: bodyText.slice(0, 140),
        url: `/${locale}/${fPath}/${catSlug}/${th.id}`,
        cover_url: null,
      };
    }),
  ];

  return NextResponse.json({ results });
}
