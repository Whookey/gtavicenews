// NOTE: relative imports, not the "@/" alias, on purpose. This module is
// pulled into the Netlify background function bundle (netlify/functions/
// pipeline-worker-background.mts -> run-game -> publisher -> here), and that
// bundler does not read Next.js's tsconfig `paths`, so an aliased *value*
// import makes the whole function fail to load — silently, because a
// background function has already returned 202 to its caller by then.
import { TwitterApi } from 'twitter-api-v2';
import { SITE_URL } from '../seo';
import { newsPath } from '../paths';
import type { Locale } from '../../types';

const GAME_HASHTAGS: Record<string, string> = {
  gta6: '#GTA6 #GTAVI',
  gta_online: '#GTAOnline',
  gta5: '#GTA5 #GTAV',
  gta4: '#GTA4',
  gta_sa: '#SanAndreas',
  gta_vc: '#ViceCity',
  gta3: '#GTA3',
  gta_series: '#GTA',
};

let cachedClient: TwitterApi | null | undefined;

function getClient(): TwitterApi | null {
  if (cachedClient !== undefined) return cachedClient;

  const appKey = process.env.X_API_KEY;
  const appSecret = process.env.X_API_SECRET;
  const accessToken = process.env.X_ACCESS_TOKEN;
  const accessSecret = process.env.X_ACCESS_TOKEN_SECRET;

  if (!appKey || !appSecret || !accessToken || !accessSecret) {
    cachedClient = null;
    return null;
  }

  cachedClient = new TwitterApi({ appKey, appSecret, accessToken, accessSecret });
  return cachedClient;
}

function buildTweetText(opts: {
  title: string;
  gameKey: string;
  locale: Locale;
  slug: string;
}): string {
  const url = `${SITE_URL}/${opts.locale}/${newsPath(opts.locale)}/${opts.slug}`;
  const hashtags = GAME_HASHTAGS[opts.gameKey] ?? '#GTA';
  // X shortens any URL to 23 chars via t.co regardless of real length; leave
  // headroom for hashtags + spacing rather than computing exact live counts.
  const reserved = 23 + hashtags.length + 2;
  const maxTitle = 280 - reserved;
  const title = opts.title.length > maxTitle ? `${opts.title.slice(0, maxTitle - 1)}…` : opts.title;
  return `${title}\n\n${hashtags}\n${url}`;
}

export async function postArticleToX(article: {
  title: string;
  gameKey: string;
  locale: Locale;
  slug: string;
}): Promise<void> {
  const client = getClient();
  if (!client) return; // Credentials not configured — silently skip, never block publish.

  try {
    const text = buildTweetText(article);
    await client.v2.tweet(text);
  } catch (err) {
    console.error('[X] Failed to post tweet:', err instanceof Error ? err.message : err);
  }
}
