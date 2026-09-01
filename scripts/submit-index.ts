/**
 * Submit every live URL to IndexNow once.
 *
 * The per-article ping in `revalidateForArticle` only covers what is
 * published from now on. The 193 articles already on the site were never
 * announced to anyone, and 140 of them have just had their cover image
 * replaced — a crawler holding the old version has a page whose main image no
 * longer exists in our database.
 *
 * Safe to re-run; engines deduplicate. Not something to run on a schedule
 * though: repeatedly submitting unchanged URLs is what the protocol asks
 * publishers not to do.
 *
 *   npx tsx scripts/submit-index.ts
 */

import './_env';
import { createAdminClient } from '../src/lib/supabase/admin';
import { submitToIndexNow } from '../src/lib/newsroom/indexnow';
import { SITE_URL } from '../src/config/site';
import { LOCALE_CODES } from '../src/config/locales';

async function main() {
  const sb = createAdminClient();
  const urls: string[] = [];

  for (const locale of LOCALE_CODES) {
    urls.push(`${SITE_URL}/${locale}`);
    urls.push(`${SITE_URL}/${locale}/news`);
    urls.push(`${SITE_URL}/${locale}/guides`);
    urls.push(`${SITE_URL}/${locale}/games`);
  }

  const PAGE = 500;
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await sb
      .from('articles')
      .select('locale, slug')
      .eq('status', 'published')
      .is('deleted_at', null)
      .eq('noindex', false)
      .range(from, from + PAGE - 1);
    if (error) throw error;
    if (!data?.length) break;
    for (const a of data) urls.push(`${SITE_URL}/${a.locale}/news/${a.slug}`);
    if (data.length < PAGE) break;
  }

  console.log(`submitting ${urls.length} URLs`);
  const ok = await submitToIndexNow(urls);
  console.log(ok ? 'accepted' : 'not accepted — check INDEXNOW_KEY and the key file');
}

main().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });
