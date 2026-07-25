/**
 * Prints the most recently published articles (full body) for manual quality review.
 * Usage: npx tsx scripts/inspect-latest.ts [limit] [locale]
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

async function main() {
  const { createAdminClient } = await import('../src/lib/supabase/admin');
  const sb = createAdminClient();

  const limit = Number(process.argv[2] ?? 10);
  const locale = process.argv[3];

  let q = sb.from('articles')
    .select('id, locale, game_key, category, title, summary, body_html, cover_url, cover_alt, trust_label, confidence_score, review_status, created_at, content_hash')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (locale) q = q.eq('locale', locale);

  const { data, error } = await q;
  if (error) { console.error(error); process.exit(1); }

  for (const a of data ?? []) {
    console.log(`\n${'='.repeat(80)}`);
    console.log(`[${a.locale}] ${a.title}`);
    console.log(`game=${a.game_key} category=${a.category} trust=${a.trust_label} confidence=${a.confidence_score} status=${a.review_status}`);
    console.log(`cover=${a.cover_url ?? 'none'} alt="${a.cover_alt ?? ''}"`);
    console.log(`created=${a.created_at}`);
    console.log(`\nSummary: ${a.summary}`);
    console.log(`\nBody:\n${a.body_html}`);
  }
  console.log(`\n${'='.repeat(80)}\nTotal: ${data?.length ?? 0}`);
}

main().catch(err => { console.error(err); process.exit(1); });
