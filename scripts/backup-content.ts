/**
 * Full paginated JSON export of every table about to be wiped, plus a
 * profiles snapshot and a storage bucket manifest. Run before reset-content.ts.
 *
 * Usage: npx tsx scripts/backup-content.ts
 * Output: backups/<ISO-timestamp>/*.json + manifest.json
 */

import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';

const here = dirname(fileURLToPath(import.meta.url));
const envPath = resolve(here, '..', '.env.local');
for (const line of readFileSync(envPath, 'utf8').split(/\r?\n/)) {
  const m = line.match(/^([A-Z_][A-Z0-9_]*)=(.*)$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim();
}

const TABLES_TO_BACKUP = [
  'article_sources', 'content_images', 'articles', 'guides',
  'feed_items', 'feed_sources',
  'pipeline_runs', 'pipeline_config',
  'thread_votes', 'reply_votes', 'saved_threads', 'forum_replies', 'forum_threads',
  'theory_votes', 'theories',
  'user_achievements', 'crew_members', 'crews',
  'notifications', 'reports',
  'poll_votes', 'polls',
  'profiles', // full snapshot for reference, not wiped
];

const BUCKETS_TO_MANIFEST = ['posts', 'content', 'avatars', 'banners', 'theory-covers'];

async function main() {
  const { createAdminClient } = await import('../src/lib/supabase/admin');
  const sb = createAdminClient();

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const outDir = resolve(here, '..', 'backups', timestamp);
  mkdirSync(outDir, { recursive: true });

  console.log(`\n━━ Backup → ${outDir} ━━\n`);

  const manifest: Record<string, number> = {};

  for (const table of TABLES_TO_BACKUP) {
    const rows: unknown[] = [];
    let from = 0;
    const PAGE = 1000;
    for (;;) {
      const { data, error } = await sb.from(table).select('*').range(from, from + PAGE - 1);
      if (error) throw new Error(`${table}: ${error.message}`);
      rows.push(...(data ?? []));
      if (!data || data.length < PAGE) break;
      from += PAGE;
    }
    writeFileSync(resolve(outDir, `${table}.json`), JSON.stringify(rows, null, 2));
    manifest[table] = rows.length;
    console.log(`  ${table.padEnd(20)} ${rows.length} rows`);
  }

  // Storage manifest — paths + sizes, not binary content (buckets are hotlinked
  // external images or user uploads; not worth pulling bytes into git).
  const storageManifest: Record<string, Array<{ path: string; size?: number; created_at?: string }>> = {};
  for (const bucket of BUCKETS_TO_MANIFEST) {
    async function walk(prefix: string): Promise<Array<{ path: string; size?: number; created_at?: string }>> {
      const { data, error } = await sb.storage.from(bucket).list(prefix, { limit: 1000 });
      if (error) return []; // bucket may not exist yet (e.g. 'posts')
      const out: Array<{ path: string; size?: number; created_at?: string }> = [];
      for (const entry of data ?? []) {
        const full = prefix ? `${prefix}/${entry.name}` : entry.name;
        if (entry.id === null) {
          out.push(...(await walk(full)));
        } else {
          out.push({ path: full, size: entry.metadata?.size, created_at: entry.created_at ?? undefined });
        }
      }
      return out;
    }
    storageManifest[bucket] = await walk('');
    console.log(`  storage:${bucket.padEnd(13)} ${storageManifest[bucket].length} objects`);
  }
  writeFileSync(resolve(outDir, 'storage_manifest.json'), JSON.stringify(storageManifest, null, 2));

  let gitCommit = 'unknown';
  try {
    gitCommit = execSync('git rev-parse HEAD', { cwd: resolve(here, '..') }).toString().trim();
  } catch {
    // not fatal
  }

  writeFileSync(
    resolve(outDir, 'manifest.json'),
    JSON.stringify({ timestamp, gitCommit, rowCounts: manifest }, null, 2),
  );

  console.log(`\n━━ Backup complete: ${outDir} ━━\n`);
  console.log(outDir);
}

main().catch(err => {
  console.error('[backup-content] FAILED:', err?.message ?? err);
  process.exit(1);
});
