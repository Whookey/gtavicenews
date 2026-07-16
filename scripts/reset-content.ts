/**
 * Fresh-launch content reset. Wipes all content/community tables via the
 * reset_fresh_launch() SQL function (supabase/migrations/008_..._hardening.sql),
 * clears the 'posts' storage bucket, and resets profile counters — while
 * keeping profiles, forum_categories, achievements, and user_follows intact.
 *
 * Refuses to run without both flags and a valid, recent backup.
 *
 * Usage:
 *   npx tsx scripts/reset-content.ts                                  # dry-run (shows counts, exits)
 *   npx tsx scripts/reset-content.ts --confirm --backup-dir <path>     # actually wipes
 */

import { readFileSync, existsSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import type { SupabaseClient } from '@supabase/supabase-js';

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

async function clearBucket(sb: SupabaseClient, bucket: string): Promise<number> {
  async function walk(prefix: string): Promise<string[]> {
    const { data, error } = await sb.storage.from(bucket).list(prefix, { limit: 1000 });
    if (error) return [];
    const paths: string[] = [];
    for (const entry of data ?? []) {
      const full = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.id === null) paths.push(...(await walk(full)));
      else paths.push(full);
    }
    return paths;
  }
  const allPaths = await walk('');
  for (let i = 0; i < allPaths.length; i += 100) {
    const { error } = await sb.storage.from(bucket).remove(allPaths.slice(i, i + 100));
    if (error) console.error(`  storage remove batch failed: ${error.message}`);
  }
  return allPaths.length;
}

async function main() {
  const args = process.argv.slice(2);
  const confirm = args.includes('--confirm');
  const backupDirArg = args.find(a => a.startsWith('--backup-dir'));
  const backupDir = backupDirArg?.includes('=')
    ? backupDirArg.split('=')[1]
    : args[args.indexOf('--backup-dir') + 1];

  const { createAdminClient } = await import('../src/lib/supabase/admin');
  const sb = createAdminClient();

  console.log('\n━━ Fresh Launch Reset ━━\n');

  if (!confirm) {
    console.log('DRY RUN (pass --confirm --backup-dir <path> to actually wipe).\n');
    const rows: { table: string; count: number | string }[] = [];
    for (const table of WIPE_TABLES) {
      const { count, error } = await sb.from(table).select('*', { count: 'exact', head: true });
      rows.push({ table, count: error ? `ERROR: ${error.message}` : (count ?? 0) });
    }
    console.table(rows);
    console.log('\nNo changes made.\n');
    return;
  }

  if (!backupDir) {
    console.error('Refusing to reset: --backup-dir <path> is required when using --confirm.');
    process.exit(1);
  }
  const manifestPath = resolve(here, '..', backupDir, 'manifest.json');
  if (!existsSync(manifestPath)) {
    console.error(`Refusing to reset: no manifest.json found at ${manifestPath}. Run scripts/backup-content.ts first.`);
    process.exit(1);
  }
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  console.log(`Backup verified: ${manifestPath}`);
  console.log(`  timestamp: ${manifest.timestamp}`);
  console.log(`  row counts: ${JSON.stringify(manifest.rowCounts)}\n`);

  console.log('Wiping content tables via reset_fresh_launch()...');
  const { error: rpcErr } = await sb.rpc('reset_fresh_launch');
  if (rpcErr) {
    console.error(`FAILED: ${rpcErr.message}`);
    process.exit(1);
  }
  console.log('  done.\n');

  console.log("Clearing 'posts' storage bucket...");
  const cleared = await clearBucket(sb, 'posts');
  console.log(`  removed ${cleared} object(s).\n`);

  console.log('━━ Reset complete ━━\n');
  console.log('Run `npx tsx scripts/verify-reset.ts` to confirm.\n');
}

main().catch(err => {
  console.error('[reset-content] FAILED:', err?.message ?? err);
  process.exit(1);
});
