import type { SupabaseClient } from '@supabase/supabase-js';

/**
 * Auto-creates community engagement around freshly published articles —
 * a forum discussion thread per locale variant, and (for debate-worthy
 * rumor/speculation stories) a poll. No AI call needed: templated from the
 * article's own summary/title, same static-seed style as
 * supabase/migrations/007_polls.sql's launch poll.
 *
 * Both functions are best-effort: failures must never roll back the article
 * publish (matches the existing defensive style in publisher.ts, e.g.
 * article_sources insert failures don't block the main publish either).
 */

const CATEGORY_TO_FORUM_SLUG: Record<string, string> = {
  official_news: 'leaks',
  rumors: 'leaks',
  leaks: 'leaks',
  easter_eggs: 'leaks',
  theories: 'theories',
  characters: 'characters',
  locations: 'map',
  vehicles: 'vehicles-weapons',
  weapons: 'vehicles-weapons',
  rockstar_history: 'rockstar-history',
  gameplay_analysis: 'general',
  community: 'general',
  opinion: 'general',
};

interface ArticleForThread {
  id: string;
  locale: string;
  title: string;
  summary: string;
  category: string;
}

function newsPathFor(locale: string): string {
  return locale === 'tr' ? 'haberler' : locale === 'es' ? 'noticias' : locale === 'de' ? 'nachrichten' : 'news';
}

function threadBody(article: ArticleForThread): string {
  const link = `/${article.locale}/${newsPathFor(article.locale)}/`; // slug appended by caller-side link text is enough context here
  const cta = article.locale === 'tr' ? 'Ne düşünüyorsun? Tartışmaya katıl.'
    : article.locale === 'es' ? '¿Qué opinas? Únete al debate.'
    : article.locale === 'de' ? 'Was denkst du? Diskutiere mit.'
    : 'What do you think? Join the discussion.';
  return `<p>${article.summary}</p><p><a href="${link}">${article.title}</a></p><p>${cta}</p>`;
}

/** One forum thread per locale variant — mirrors the site's per-locale content architecture. */
export async function createAutoDiscussionThread(sb: SupabaseClient, article: ArticleForThread): Promise<void> {
  try {
    const slug = CATEGORY_TO_FORUM_SLUG[article.category] ?? 'general';
    const { data: category } = await sb.from('forum_categories').select('id').eq('slug', slug).maybeSingle();
    if (!category) return;

    const { error } = await sb.from('forum_threads').insert({
      category_id: category.id,
      author_id: null,
      locale: article.locale,
      title: article.title,
      body_html: threadBody(article),
      tags: [],
      status: 'published',
      is_shadow_banned: false,
      source_article_id: article.id,
      vote_score: 0,
      reply_count: 0,
      view_count: 0,
      last_reply_at: new Date().toISOString(),
    });

    // Unique index on source_article_id makes retries idempotent — a
    // duplicate-key conflict here is expected/harmless, not an error to log.
    if (error && error.code !== '23505') {
      console.error(`[auto-discussion] thread insert failed for ${article.locale}:`, error.message);
    }
  } catch (err) {
    console.error('[auto-discussion] createAutoDiscussionThread threw:', err instanceof Error ? err.message : err);
  }
}

interface StoryForPoll {
  id: string; // lead locale's article id — used as source_article_id
  trustLabel: string;
  titleByLocale: Record<string, string>;
}

const POLL_QUESTION_TEMPLATE: Record<string, string> = {
  en: 'Do you think this is true: "{title}"?',
  tr: 'Bunun doğru olduğunu düşünüyor musun: "{title}"?',
  es: '¿Crees que esto es cierto: "{title}"?',
  de: 'Glaubst du, das stimmt: "{title}"?',
};

const POLL_OPTIONS = [
  { id: 'likely', label_en: 'Likely true', label_tr: 'Muhtemelen doğru', label_es: 'Probablemente cierto', label_de: 'Wahrscheinlich wahr' },
  { id: 'possible', label_en: 'Possible', label_tr: 'Mümkün', label_es: 'Posible', label_de: 'Möglich' },
  { id: 'fake', label_en: 'Not buying it', label_tr: 'İnanmıyorum', label_es: 'No me lo creo', label_de: 'Glaube ich nicht' },
];

/** One poll per story (not per locale) — polls hold all 4 locale variants in one row. */
export async function createAutoPoll(sb: SupabaseClient, story: StoryForPoll): Promise<void> {
  if (story.trustLabel !== 'rumor' && story.trustLabel !== 'speculation') return;

  try {
    const enTitle = story.titleByLocale.en ?? Object.values(story.titleByLocale)[0] ?? '';
    const question = (locale: string) =>
      (POLL_QUESTION_TEMPLATE[locale] ?? POLL_QUESTION_TEMPLATE.en).replace('{title}', story.titleByLocale[locale] ?? enTitle);

    const { error } = await sb.from('polls').insert({
      question_en: question('en'),
      question_tr: question('tr'),
      question_es: question('es'),
      question_de: question('de'),
      options: POLL_OPTIONS,
      is_active: true,
      source_article_id: story.id,
    });

    if (error && error.code !== '23505') {
      console.error('[auto-discussion] poll insert failed:', error.message);
    }
  } catch (err) {
    console.error('[auto-discussion] createAutoPoll threw:', err instanceof Error ? err.message : err);
  }
}
