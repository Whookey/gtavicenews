/**
 * Post-reset assertions. Run after scripts/reset-content.ts --confirm.
 *
 * Usage: npx tsx scripts/verify-reset.ts [--profiles-before N] [--follows-before N]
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
  'pipeline_runs',
  'thread_votes', 'reply_votes', 'saved_threads', 'forum_replies', 'forum_threads',
  'theory_votes', 'theories',
  'user_achievements', 'crew_members', 'crews',
  'notifications', 'reports',
  'poll_votes', 'polls',
];

function argVal(flag: string): number | undefined {
  const i = process.argv.indexOf(flag);
  return i >= 0 ? Number(process.argv[i + 1]) : undefined;
}

async function main() {
  const { createAdminClient } = await import('../src/lib/supabase/admin');
  const sb = createAdminClient();

  console.log('\n━━ Verify Reset ━━\n');
  let failures = 0;

  for (const table of WIPE_TABLES) {
    const { count, error } = await sb.from(table).select('*', { count: 'exact', head: true });
    const ok = !error && count === 0;
    if (!ok) failures++;
    console.log(`  ${ok ? 'OK  ' : 'FAIL'} ${table.padEnd(20)} count=${error ? error.message : count}`);
  }

  const { data: pc, error: pcErr } = await sb.from('pipeline_config').select('*');
  const pcOk = !pcErr && pc?.length === 1;
  if (!pcOk) failures++;
  console.log(`  ${pcOk ? 'OK  ' : 'FAIL'} pipeline_config has exactly 1 row (found ${pc?.length ?? 'error'})`);

  const { data: fc } = await sb.from('forum_categories').select('*');
  const fcOk = fc?.length === 10;
  if (!fcOk) failures++;
  console.log(`  ${fcOk ? 'OK  ' : 'FAIL'} forum_categories has 10 rows (found ${fc?.length})`);

  const { data: ach } = await sb.from('achievements').select('*');
  const achOk = ach?.length === 12;
  if (!achOk) failures++;
  console.log(`  ${achOk ? 'OK  ' : 'FAIL'} achievements has 12 rows (found ${ach?.length})`);

  const { data: profiles } = await sb.from('profiles').select('*');
  const profilesBefore = argVal('--profiles-before');
  const profilesOk = profilesBefore === undefined || profiles?.length === profilesBefore;
  if (!profilesOk) failures++;
  console.log(`  ${profilesOk ? 'OK  ' : 'FAIL'} profiles row count unchanged (found ${profiles?.length}${profilesBefore !== undefined ? `, expected ${profilesBefore}` : ''})`);

  const countersOk = (profiles ?? []).every(p =>
    p.xp === 0 && p.level === 1 && p.reputation === 0 &&
    p.post_count === 0 && p.theory_count === 0 &&
    p.follower_count === 0 && p.following_count === 0 &&
    p.streak_days === 0 && Array.isArray(p.badge_ids) && p.badge_ids.length === 0,
  );
  if (!countersOk) failures++;
  console.log(`  ${countersOk ? 'OK  ' : 'FAIL'} all profile counters reset to defaults`);

  const { count: followsCount } = await sb.from('user_follows').select('*', { count: 'exact', head: true });
  const followsBefore = argVal('--follows-before');
  const followsOk = followsBefore === undefined || followsCount === followsBefore;
  if (!followsOk) failures++;
  console.log(`  ${followsOk ? 'OK  ' : 'FAIL'} user_follows unchanged (found ${followsCount}${followsBefore !== undefined ? `, expected ${followsBefore}` : ''})`);

  const { data: postsBucket, error: postsErr } = await sb.storage.from('posts').list('', { limit: 10 });
  const postsOk = !postsErr && (postsBucket?.length ?? 0) === 0;
  if (!postsOk) failures++;
  console.log(`  ${postsOk ? 'OK  ' : 'FAIL'} 'posts' bucket is empty (found ${postsBucket?.length ?? postsErr?.message})`);

  console.log(`\n━━ ${failures === 0 ? 'ALL CHECKS PASSED' : `${failures} CHECK(S) FAILED`} ━━\n`);
  if (failures > 0) process.exit(1);
}

main().catch(err => {
  console.error('[verify-reset] FAILED:', err?.message ?? err);
  process.exit(1);
});
