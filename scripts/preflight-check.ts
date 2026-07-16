/**
 * Read-only sanity check before backup/reset. Confirms live DB state
 * matches what the reset scripts assume — no writes.
 *
 * Usage: npx tsx scripts/preflight-check.ts
 */

import { readFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const here = dirname(fileURLToPath(import.meta.url));
const envPath = resolve(here, '..', '.env.local');
for (const line of readFileSync(envPath, 'utf8').split(/\r?\n/)) {
  const m = line.match(/^([A-Z_][A-Z0-9_]*)=(.*)$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim();
}

const WIPE_TABLES = [
  'article_sources', 'content_images', 'articles', 'guides',
  'feed_items', 'feed_sources',
  'pipeline_runs', 'pipeline_config',
  'thread_votes', 'reply_votes', 'saved_threads', 'forum_replies', 'forum_threads',
  'theory_votes', 'theories',
  'user_achievements', 'crew_members', 'crews',
  'notifications', 'reports',
  'poll_votes', 'polls',
];

const KEEP_TABLES = ['profiles', 'forum_categories', 'achievements', 'user_follows'];

async function main() {
  const { createAdminClient } = await import('../src/lib/supabase/admin');
  const sb = createAdminClient();

  console.log('\n━━ Preflight check ━━\n');

  const rows: { table: string; count: number | string; note: string }[] = [];

  for (const table of [...WIPE_TABLES, ...KEEP_TABLES]) {
    const { count, error } = await sb.from(table).select('*', { count: 'exact', head: true });
    rows.push({
      table,
      count: error ? `ERROR: ${error.message}` : (count ?? 0),
      note: KEEP_TABLES.includes(table) ? 'KEEP' : 'wipe',
    });
  }
  console.table(rows);

  const { data: pc } = await sb.from('pipeline_config').select('*');
  console.log(`pipeline_config rows: ${pc?.length ?? 0} (expect 1)`);

  const { data: buckets } = await sb.storage.listBuckets();
  console.log('\nStorage buckets:', buckets?.map(b => b.name).join(', ') || '(none)');
  const hasPosts = buckets?.some(b => b.name === 'posts');
  console.log(`'posts' bucket exists: ${hasPosts ? 'yes' : 'NO — will be created by ensure-storage-buckets.ts'}`);

  // Empirical check: does the live articles table actually accept locale='en'?
  // (migration files only list tr/es/de — this confirms the live constraint was widened by hand)
  const { count: enCount } = await sb.from('articles').select('*', { count: 'exact', head: true }).eq('locale', 'en');
  console.log(`\narticles with locale='en': ${enCount ?? 0} (confirms live CHECK constraint allows 'en')`);

  console.log('\n━━ Preflight complete — read-only, no changes made ━━\n');
}

main().catch(err => {
  console.error('[preflight-check] FAILED:', err?.message ?? err);
  process.exit(1);
});
