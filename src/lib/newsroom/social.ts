/**
 * X publishing.
 *
 * The old integration was a link bot: it built "title + hashtags + URL" with
 * string concatenation and fired it inside the publish transaction. That meant
 * a post that carried no information, no record of what was sent, no retry,
 * and — because it ran inline — an X outage could stall publishing.
 *
 * Here posts are composed (they have to say something on their own), queued as
 * rows, and sent by a separate worker. Every send is idempotent through
 * `dedupe_key`, so the same article can never be posted twice however many
 * times the worker runs (#68, #94).
 */

import { createAdminClient } from '../supabase/admin';
import { completeJSON } from '../ai/provider';
import { buildSocialPrompt, SOCIAL_SCHEMA, PROMPT_VERSIONS } from './prompts';
import { SITE_URL } from '../../config/site';
import { getLocale } from '../../config/locales';
import { logInfo, logWarn, errMessage } from './log';

const GAME_HASHTAGS: Record<string, string> = {
  gta6: '#GTA6',
  gta_online: '#GTAOnline',
  gta5: '#GTA5',
  gta4: '#GTA4',
  gta_sa: '#SanAndreas',
  gta_vc: '#ViceCity',
  gta3: '#GTA3',
  gta_series: '#GTA',
  rockstar: '#RockstarGames',
};

/** X counts every link as 23 characters regardless of its real length. */
const TCO_LENGTH = 23;
const MAX_TWEET = 280;

interface ArticleForSocial {
  id: string;
  locale: string;
  slug: string;
  title: string;
  standfirst: string | null;
  summary: string;
  confirmation: string;
  content_type: string;
  game_key: string | null;
  cover_url: string | null;
  status: string;
  deleted_at: string | null;
}

export function articleUrl(locale: string, slug: string): string {
  return `${SITE_URL}/${locale}/news/${slug}`;
}

/**
 * Compose and queue posts for a published article.
 *
 * English only by default. Posting four languages from one account is noise,
 * not reach; per-locale accounts can be enabled by passing their locales once
 * those accounts exist (#102).
 */
export async function queueSocialForArticle(
  articleId: string,
  locales: string[] = ['en'],
): Promise<{ queued: number }> {
  const sb = createAdminClient();

  const { data, error } = await sb
    .from('articles')
    .select('id, translation_group, locale, slug, title, standfirst, summary, confirmation, content_type, game_key, cover_url, status, deleted_at')
    .eq('id', articleId)
    .single();

  if (error || !data) throw new Error(`cannot load article ${articleId}: ${error?.message}`);

  const group = (data as { translation_group: string }).translation_group;
  let queued = 0;

  for (const locale of locales) {
    const { data: localeRow } = await sb
      .from('articles')
      .select('id, locale, slug, title, standfirst, summary, confirmation, content_type, game_key, cover_url, status, deleted_at')
      .eq('translation_group', group)
      .eq('locale', locale)
      .maybeSingle();

    const article = (localeRow ?? data) as ArticleForSocial;

    // Never promote something that is not live. An unpublished or deleted
    // article behind a posted link is a broken promise to every click (#94).
    if (article.status !== 'published' || article.deleted_at) {
      await logWarn('social', 'skipping unpublished article', { articleId: article.id, status: article.status });
      continue;
    }

    const body = await composePost(article);
    if (!body) continue;

    const { error: insErr } = await sb.from('social_posts').insert({
      platform: 'x',
      locale: article.locale,
      article_id: article.id,
      post_type: postTypeFor(article),
      body,
      media_url: article.cover_url,
      // One post per article per platform, forever.
      dedupe_key: `x:${article.id}`,
      status: 'queued',
      scheduled_for: new Date().toISOString(),
    });

    // 23505 means it is already queued or sent — exactly what the key is for.
    if (insErr && insErr.code !== '23505') {
      await logWarn('social', 'queue insert failed', { error: insErr.message }, article.id);
      continue;
    }
    if (!insErr) queued++;
  }

  return { queued };
}

function postTypeFor(a: ArticleForSocial): string {
  if (a.content_type === 'breaking' && a.confirmation === 'confirmed') return 'breaking';
  if (a.content_type === 'guide' || a.content_type === 'how_to') return 'guide';
  if (a.content_type === 'easter_egg') return 'easter_egg';
  return 'article';
}

async function composePost(a: ArticleForSocial): Promise<string | null> {
  const url = articleUrl(a.locale, a.slug);
  const hashtag = GAME_HASHTAGS[a.game_key ?? 'gta_series'] ?? '#GTA';
  const language = getLocale(a.locale).englishName;

  try {
    const { system, prompt } = buildSocialPrompt({
      title: a.title,
      standfirst: a.standfirst ?? a.summary,
      confirmation: a.confirmation,
      language,
      postType: postTypeFor(a),
      url,
    });

    const { data } = await completeJSON<{ posts: string[] }>({
      task: 'social',
      system,
      prompt,
      schema: SOCIAL_SCHEMA as unknown as Record<string, unknown>,
      maxTokens: 700,
      temperature: 0.8,
      promptVersion: PROMPT_VERSIONS.social,
      refId: a.id,
    });

    const candidates = (data.posts ?? []).map(p => p.trim()).filter(Boolean);
    for (const text of candidates) {
      const assembled = assemble(text, hashtag, url);
      if (assembled) return assembled;
    }
  } catch (err) {
    await logWarn('social', 'composition failed, falling back to headline', { error: errMessage(err) }, a.id);
  }

  // Falling back to the headline is worse copy but still a valid post; a
  // model outage should not silently stop the account.
  return assemble(a.title, hashtag, url);
}

/** Fit text + hashtag + link inside the limit, trimming on a word boundary. */
function assemble(text: string, hashtag: string, url: string): string | null {
  const clean = text.replace(/\s*https?:\/\/\S+\s*/g, ' ').replace(/\s+/g, ' ').trim();
  if (!clean) return null;

  const tail = `\n\n${hashtag}\n${url}`;
  const budget = MAX_TWEET - (hashtag.length + TCO_LENGTH + 3);

  if (clean.length <= budget) return `${clean}${tail}`;

  const cut = clean.slice(0, budget - 1);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > budget * 0.6 ? cut.slice(0, lastSpace) : cut).trim()}…${tail}`;
}

// ─── Sending ───────────────────────────────────────────────────────────────

export interface SendResult { posted: number; failed: number; skipped: number }


/**
 * How many posts the account may still send this calendar month.
 *
 * X's free API tier allows 500 posts a month, and it does not degrade
 * gracefully — it returns 402 and the queue simply stops. That is what
 * happened on the first busy day: eight posts went out, then every subsequent
 * attempt failed, retried three times and was marked permanently failed. The
 * stories were fine; the account just went quiet, and nothing said why.
 *
 * A budget makes the limit ours rather than theirs. Posts that do not fit
 * stay queued instead of burning their three attempts against a wall, and the
 * reason is logged once per pass rather than as a stream of API errors.
 *
 * 450 rather than 500 leaves room for the retries and for the manual post
 * that gets sent from the phone during a launch.
 */
const MONTHLY_POST_BUDGET = Number(process.env.X_MONTHLY_POST_BUDGET ?? 450);

/**
 * The daily cap is the one that actually bites. Observed live: eight posts
 * went out, and everything after that returned 402 for the rest of the day.
 * Well under the monthly allowance, so the free tier is metering per day too.
 * Ten is set below what we saw accepted rather than at it.
 */
const DAILY_POST_BUDGET = Number(process.env.X_DAILY_POST_BUDGET ?? 10);

async function postedSince(sb: ReturnType<typeof createAdminClient>, since: Date): Promise<number | null> {
  const { count, error } = await sb
    .from('social_posts')
    .select('*', { count: 'exact', head: true })
    .eq('status', 'posted')
    .gte('posted_at', since.toISOString());
  return error ? null : (count ?? 0);
}

async function budgetRemaining(sb: ReturnType<typeof createAdminClient>): Promise<number> {
  const monthStart = new Date();
  monthStart.setUTCDate(1);
  monthStart.setUTCHours(0, 0, 0, 0);

  const dayStart = new Date(Date.now() - 24 * 3600_000);

  const [monthCount, dayCount] = await Promise.all([
    postedSince(sb, monthStart),
    postedSince(sb, dayStart),
  ]);

  // A failed count must not silently stop posting: assume there is room and
  // let the API be the authority, which is the behaviour we had before.
  if (monthCount === null || dayCount === null) return DAILY_POST_BUDGET;

  return Math.max(0, Math.min(
    MONTHLY_POST_BUDGET - monthCount,
    DAILY_POST_BUDGET - dayCount,
  ));
}

/**
 * Send everything due.
 *
 * Rate limited deliberately below X's own ceiling: the account's value is that
 * people follow it, and an account that posts eight times in a minute gets
 * muted regardless of what the API allows.
 */
export async function sendQueuedPosts(max = 4): Promise<SendResult> {
  const sb = createAdminClient();
  const out: SendResult = { posted: 0, failed: 0, skipped: 0 };

  if (!hasCredentials()) {
    await logWarn('social', 'X credentials not configured, leaving queue untouched');
    return out;
  }

  const remaining = await budgetRemaining(sb);
  if (remaining <= 0) {
    await logWarn('social', 'X post budget spent, holding the queue', {
      daily: DAILY_POST_BUDGET, monthly: MONTHLY_POST_BUDGET,
    });
    return out;
  }

  const { data: due } = await sb
    .from('social_posts')
    .select('id, body, media_url, article_id, attempts')
    .eq('status', 'queued')
    .lte('scheduled_for', new Date().toISOString())
    .order('scheduled_for')
    .limit(Math.min(max, remaining));

  for (const post of due ?? []) {
    // Claim first: a second worker that starts mid-send must not see this row
    // as available.
    const { data: claimed } = await sb
      .from('social_posts')
      .update({ status: 'posting', attempts: (post.attempts as number) + 1 })
      .eq('id', post.id)
      .eq('status', 'queued')
      .select('id');

    if (!claimed?.length) { out.skipped++; continue; }

    try {
      const id = await postToX(post.body as string);
      await sb.from('social_posts').update({
        status: 'posted', posted_at: new Date().toISOString(), external_id: id, error: null,
      }).eq('id', post.id);
      out.posted++;
    } catch (err) {
      const message = errMessage(err);

      // 402 is the access tier saying "not this month", not this post saying
      // anything. Retrying it three times over 45 minutes marks a perfectly
      // good post permanently failed and loses it; hold it for six hours and
      // give the attempt back instead.
      const rateLimited = /(402|429)/.test(message);
      if (rateLimited) {
        await sb.from('social_posts').update({
          status: 'queued',
          attempts: post.attempts as number,
          scheduled_for: new Date(Date.now() + 6 * 3600_000).toISOString(),
          error: message.slice(0, 500),
        }).eq('id', post.id);
        out.skipped++;
        continue;
      }

      const exhausted = (post.attempts as number) + 1 >= 3;
      await sb.from('social_posts').update({
        status: exhausted ? 'failed' : 'queued',
        scheduled_for: new Date(Date.now() + 15 * 60_000).toISOString(),
        error: message.slice(0, 500),
      }).eq('id', post.id);
      out.failed++;
      await logWarn('social', 'post failed', { error: message, exhausted });
    }
  }

  if (out.posted > 0) await logInfo('social', `posted ${out.posted} to X`, { ...out });
  return out;
}

function hasCredentials(): boolean {
  return Boolean(
    process.env.X_API_KEY && process.env.X_API_SECRET &&
    process.env.X_ACCESS_TOKEN && process.env.X_ACCESS_TOKEN_SECRET,
  );
}

/**
 * Post via twitter-api-v2.
 *
 * Imported lazily so the library is only pulled into a bundle that actually
 * sends — the write path imports this module for `queueSocialForArticle` and
 * should not pay for an OAuth client it never constructs.
 */
async function postToX(text: string): Promise<string> {
  const { TwitterApi } = await import('twitter-api-v2');
  const client = new TwitterApi({
    appKey: process.env.X_API_KEY!,
    appSecret: process.env.X_API_SECRET!,
    accessToken: process.env.X_ACCESS_TOKEN!,
    accessSecret: process.env.X_ACCESS_TOKEN_SECRET!,
  });
  const res = await client.v2.tweet(text);
  return res.data.id;
}
