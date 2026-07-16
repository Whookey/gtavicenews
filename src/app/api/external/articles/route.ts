import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

// ── Auth helper ────────────────────────────────────────────────────────────
function isAuthorized(req: NextRequest): boolean {
  const key = process.env.EXTERNAL_API_KEY;
  if (!key) return false;                               // key not configured → deny all
  const header = req.headers.get('authorization') ?? '';
  return header === `Bearer ${key}`;
}

// ── Type definitions ───────────────────────────────────────────────────────
interface ArticleSource {
  source_name: string;
  source_url: string;
  source_date?: string | null;
}

interface IncomingArticle {
  locale: string;
  slug: string;
  title: string;
  summary: string;
  body_html: string;
  category: string;
  tags?: string[];
  trust_label?: string;
  cover_url?: string | null;
  cover_alt?: string | null;
  author_name?: string;
  confidence_score?: number;
  source_quality?: string;
  is_ai_generated?: boolean;
  published_at?: string | null;
  sources?: ArticleSource[];
}

const VALID_LOCALES    = ['en', 'tr', 'es', 'de'];
const VALID_CATEGORIES = [
  'official_news', 'rumors', 'leaks', 'theories', 'gameplay_analysis',
  'characters', 'locations', 'vehicles', 'weapons', 'rockstar_history',
  'community', 'guides', 'easter_eggs', 'opinion',
];
const VALID_TRUST      = ['official', 'trusted_source', 'rumor', 'speculation'];
const VALID_QUALITY    = ['high', 'medium', 'low'];
const VALID_GAME_KEYS  = ['gta6', 'gta_online', 'gta5', 'gta4', 'gta_sa', 'gta_vc', 'gta3', 'gta_series'];

// ── POST /api/external/articles ────────────────────────────────────────────
export async function POST(req: NextRequest) {
  // 1. Auth check
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized — provide Authorization: Bearer <EXTERNAL_API_KEY>' }, { status: 401 });
  }

  // 2. Parse body
  let body: { articles?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  if (!Array.isArray(body.articles) || body.articles.length === 0) {
    return NextResponse.json({ error: 'articles must be a non-empty array' }, { status: 400 });
  }

  if (body.articles.length > 10) {
    return NextResponse.json({ error: 'Maximum 10 articles per request' }, { status: 400 });
  }

  // 3. Validate each article
  const articles = body.articles as IncomingArticle[];
  const errors: string[] = [];

  for (let i = 0; i < articles.length; i++) {
    const a = articles[i];
    const prefix = `articles[${i}]`;

    if (!a.locale || !VALID_LOCALES.includes(a.locale))
      errors.push(`${prefix}.locale must be one of: ${VALID_LOCALES.join(', ')}`);
    if (!a.slug || typeof a.slug !== 'string' || a.slug.trim().length < 3)
      errors.push(`${prefix}.slug is required (min 3 chars)`);
    if (!a.title || typeof a.title !== 'string' || a.title.trim().length < 3)
      errors.push(`${prefix}.title is required (min 3 chars)`);
    if (!a.summary || typeof a.summary !== 'string' || a.summary.trim().length < 10)
      errors.push(`${prefix}.summary is required (min 10 chars)`);
    if (!a.body_html || typeof a.body_html !== 'string' || a.body_html.trim().length < 20)
      errors.push(`${prefix}.body_html is required (min 20 chars)`);
    if (!a.category || !VALID_CATEGORIES.includes(a.category))
      errors.push(`${prefix}.category must be one of: ${VALID_CATEGORIES.join(', ')}`);
    if (a.trust_label && !VALID_TRUST.includes(a.trust_label))
      errors.push(`${prefix}.trust_label must be one of: ${VALID_TRUST.join(', ')}`);
    if (a.source_quality && !VALID_QUALITY.includes(a.source_quality))
      errors.push(`${prefix}.source_quality must be one of: ${VALID_QUALITY.join(', ')}`);
    if ((a as IncomingArticle & { game_key?: string }).game_key && !VALID_GAME_KEYS.includes((a as IncomingArticle & { game_key?: string }).game_key!))
      errors.push(`${prefix}.game_key must be one of: ${VALID_GAME_KEYS.join(', ')}`);
    if (a.confidence_score !== undefined && (typeof a.confidence_score !== 'number' || a.confidence_score < 0 || a.confidence_score > 1))
      errors.push(`${prefix}.confidence_score must be a number between 0 and 1`);
  }

  if (errors.length > 0) {
    return NextResponse.json({ error: 'Validation failed', details: errors }, { status: 400 });
  }

  // 4. Insert all articles under the same translation_group
  const translationGroup = crypto.randomUUID();
  const now = new Date().toISOString();
  const sbAdmin = createAdminClient();

  const insertedArticles: { id: string; locale: string; slug: string }[] = [];
  const insertErrors: string[] = [];

  for (const article of articles) {
    const articleGameKey = (article as IncomingArticle & { game_key?: string }).game_key ?? 'gta6';

    const baseRow = {
      translation_group: translationGroup,
      locale: article.locale,
      slug: article.slug.trim(),
      title: article.title.trim(),
      summary: article.summary.trim(),
      body_html: article.body_html,
      category: article.category,
      tags: Array.isArray(article.tags) ? article.tags : [],
      trust_label: article.trust_label ?? 'trusted_source',
      status: 'published',
      review_status: 'published',
      cover_url: article.cover_url ?? null,
      cover_alt: article.cover_alt ?? null,
      author_name: article.author_name ?? 'External AI',
      confidence_score: article.confidence_score ?? null,
      source_quality: article.source_quality ?? null,
      is_ai_generated: article.is_ai_generated !== false,
      published_at: article.published_at ?? now,
    };

    // Try with game_key first; if column doesn't exist fall back without it
    let inserted: { id: string } | null = null;
    let insertErr: { message: string } | null = null;

    const withGameKey = { ...baseRow, game_key: articleGameKey };
    const r1 = await sbAdmin.from('articles').insert(withGameKey).select('id').single();
    if (r1.error?.message?.includes('game_key')) {
      // Column doesn't exist yet — insert without it
      const r2 = await sbAdmin.from('articles').insert(baseRow).select('id').single();
      inserted = r2.data;
      insertErr = r2.error;
    } else {
      inserted = r1.data;
      insertErr = r1.error;
    }

    if (insertErr || !inserted) {
      insertErrors.push(`[${article.locale}/${article.slug}] ${insertErr?.message ?? 'Insert failed'}`);
      continue;
    }

    insertedArticles.push({ id: inserted.id, locale: article.locale, slug: article.slug.trim() });

    // Insert sources if provided
    const sources = article.sources ?? [];
    if (sources.length > 0) {
      const { error: srcErr } = await sbAdmin.from('article_sources').insert(
        sources.map((src, idx) => ({
          article_id: inserted.id,
          source_name: src.source_name,
          source_url: src.source_url,
          source_date: src.source_date ?? null,
          sort_order: idx,
        }))
      );
      if (srcErr) {
        insertErrors.push(`[${article.locale}/${article.slug}] sources: ${srcErr.message}`);
      }
    }
  }

  // 5. Return result
  if (insertedArticles.length === 0) {
    return NextResponse.json(
      { error: 'All inserts failed', details: insertErrors },
      { status: 500 }
    );
  }

  return NextResponse.json(
    {
      success: true,
      translation_group: translationGroup,
      inserted: insertedArticles.length,
      failed: insertErrors.length,
      articles: insertedArticles,
      ...(insertErrors.length > 0 ? { warnings: insertErrors } : {}),
    },
    { status: 201 }
  );
}
