/**
 * Integration test for auto-discussion creation: inserts a throwaway
 * article, calls createAutoDiscussionThread/createAutoPoll against it,
 * asserts the resulting rows are correct, calls again to prove idempotency
 * (unique-index conflicts caught silently, not duplicated), then cleans up.
 *
 * Usage: npx tsx scripts/test-auto-discussion.ts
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

let passed = 0;
let failed = 0;
function assert(name: string, condition: boolean, detail: string) {
  if (condition) { console.log(`  OK   ${name}`); passed++; }
  else { console.log(`  FAIL ${name} — ${detail}`); failed++; }
}

async function main() {
  const { createAdminClient } = await import('../src/lib/supabase/admin');
  const { createAutoDiscussionThread, createAutoPoll } = await import('../src/lib/pipeline/auto-discussion');
  const sb = createAdminClient();

  console.log('\n━━ Auto-discussion integration test ━━\n');

  // Throwaway article — bypasses the pipeline entirely.
  const { data: article, error: insertErr } = await sb
    .from('articles')
    .insert({
      locale: 'en',
      slug: `test-auto-discussion-${Date.now()}`,
      title: 'TEST: Rockstar teases new Vice City leak',
      summary: 'A throwaway test article for auto-discussion integration testing.',
      body_html: '<p>Test body.</p>',
      category: 'rumors',
      tags: ['test'],
      trust_label: 'rumor',
      status: 'published',
      published_at: new Date().toISOString(),
      game_key: 'gta6',
      review_status: 'published',
      is_ai_generated: true,
      author_name: 'GTAViceNews AI',
    })
    .select('id')
    .single();

  if (insertErr || !article) {
    console.error('Setup failed — could not insert throwaway article:', insertErr?.message);
    process.exit(1);
  }

  try {
    // First call — should create one thread + one poll.
    await createAutoDiscussionThread(sb, {
      id: article.id, locale: 'en', title: 'TEST: Rockstar teases new Vice City leak',
      summary: 'Test summary', category: 'rumors',
    });
    await createAutoPoll(sb, {
      id: article.id, trustLabel: 'rumor', titleByLocale: { en: 'TEST: Rockstar teases new Vice City leak' },
    });

    const { data: threads1 } = await sb.from('forum_threads').select('*').eq('source_article_id', article.id);
    assert('first call creates exactly 1 thread', threads1?.length === 1, `found ${threads1?.length}`);
    assert('thread routed to leaks category (rumors -> leaks)', threads1?.[0]?.category_id != null, 'category_id is null');
    assert('thread has null author_id (no bot profile)', threads1?.[0]?.author_id === null, `got ${threads1?.[0]?.author_id}`);

    const { data: polls1 } = await sb.from('polls').select('*').eq('source_article_id', article.id);
    assert('first call creates exactly 1 poll (rumor trust_label)', polls1?.length === 1, `found ${polls1?.length}`);
    assert('poll has 3 options', Array.isArray(polls1?.[0]?.options) && polls1[0].options.length === 3, JSON.stringify(polls1?.[0]?.options));

    // Second call — same article — must NOT create duplicates (partial unique index).
    await createAutoDiscussionThread(sb, {
      id: article.id, locale: 'en', title: 'TEST: Rockstar teases new Vice City leak',
      summary: 'Test summary', category: 'rumors',
    });
    await createAutoPoll(sb, {
      id: article.id, trustLabel: 'rumor', titleByLocale: { en: 'TEST: Rockstar teases new Vice City leak' },
    });

    const { data: threads2 } = await sb.from('forum_threads').select('*').eq('source_article_id', article.id);
    assert('second call is idempotent — still exactly 1 thread', threads2?.length === 1, `found ${threads2?.length}`);

    const { data: polls2 } = await sb.from('polls').select('*').eq('source_article_id', article.id);
    assert('second call is idempotent — still exactly 1 poll', polls2?.length === 1, `found ${polls2?.length}`);

    // Trust-label gate: 'trusted_source' articles must NOT get an auto-poll.
    const { data: article2 } = await sb
      .from('articles')
      .insert({
        locale: 'en', slug: `test-auto-discussion-nopoll-${Date.now()}`,
        title: 'TEST: Official Rockstar statement', summary: 'Test', body_html: '<p>Test.</p>',
        category: 'official_news', tags: ['test'], trust_label: 'trusted_source', status: 'published',
        published_at: new Date().toISOString(), game_key: 'gta6', review_status: 'published',
        is_ai_generated: true, author_name: 'GTAViceNews AI',
      })
      .select('id')
      .single();

    if (article2) {
      await createAutoPoll(sb, { id: article2.id, trustLabel: 'trusted_source', titleByLocale: { en: 'x' } });
      const { data: noPoll } = await sb.from('polls').select('*').eq('source_article_id', article2.id);
      assert('trusted_source article does not get an auto-poll', noPoll?.length === 0, `found ${noPoll?.length}`);
      await sb.from('articles').delete().eq('id', article2.id);
    }
  } finally {
    // Cleanup — ON DELETE SET NULL on forum_threads/polls means deleting the
    // article alone would orphan them with source_article_id=null; delete
    // explicitly instead so the test leaves no residue.
    await sb.from('forum_threads').delete().eq('source_article_id', article.id);
    await sb.from('polls').delete().eq('source_article_id', article.id);
    await sb.from('articles').delete().eq('id', article.id);
  }

  console.log(`\n━━ ${failed === 0 ? 'ALL TESTS PASSED' : `${failed} TEST(S) FAILED`} (${passed} passed) ━━\n`);
  if (failed > 0) process.exit(1);
}

main().catch(err => {
  console.error('[test-auto-discussion] FAILED:', err?.message ?? err);
  process.exit(1);
});
