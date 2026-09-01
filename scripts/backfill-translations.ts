/**
 * Re-queue translation for any English article missing a language edition.
 *
 * Translations fail for reasons that later stop being true — a model out of
 * quota, a QC rule that has since been corrected. When that happens the job
 * completes (it did translate the locales it could) and nothing ever comes
 * back for the one that failed, so the article quietly stays monolingual and
 * only the coverage number in the audit knows.
 *
 * This finds those gaps and queues the work again. Safe to re-run: the
 * translator skips locales that already exist.
 *
 *   npx tsx scripts/backfill-translations.ts
 */

import './_env';
import { createAdminClient } from '../src/lib/supabase/admin';
import { enqueue } from '../src/lib/newsroom/jobs';
import { LOCALE_CODES } from '../src/config/locales';

const TARGETS = LOCALE_CODES.filter(c => c !== 'en');

async function main() {
  const sb = createAdminClient();

  const { data, error } = await sb
    .from('articles')
    .select('id, locale, translation_group, title')
    .eq('status', 'published')
    .is('deleted_at', null);
  if (error) throw error;

  const byGroup = new Map<string, { en?: { id: string; title: string }; locales: Set<string> }>();
  for (const a of data ?? []) {
    const key = a.translation_group as string;
    if (!key) continue;
    const entry = byGroup.get(key) ?? { locales: new Set<string>() };
    entry.locales.add(a.locale as string);
    if (a.locale === 'en') entry.en = { id: a.id as string, title: a.title as string };
    byGroup.set(key, entry);
  }

  let queued = 0;
  for (const [, entry] of byGroup) {
    if (!entry.en) continue;
    const missing = TARGETS.filter(c => !entry.locales.has(c));
    if (missing.length === 0) continue;

    // The idempotency key includes the missing set, so an article that failed
    // one locale can be queued again without colliding with the original job.
    const id = await enqueue('translate_article', { articleId: entry.en.id }, {
      idempotencyKey: `translate:${entry.en.id}:${missing.join('-')}`,
      priority: 40,
    });
    if (id) {
      queued++;
      console.log(`  ${missing.join(', ').padEnd(10)} ${entry.en.title.slice(0, 60)}`);
    }
  }

  console.log(`\n${queued} articles queued for the languages they are missing`);
}

main().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });
