/**
 * Test script for POST /api/external/articles
 * Run: npx tsx scripts/test-external-api.ts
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

const BASE_URL = process.env.TEST_URL ?? 'http://localhost:3000';
const VALID_KEY = process.env.EXTERNAL_API_KEY ?? 'gvn_3c7e0bf3cd5b5e97375f060125e1797ecca6fc93';
const WRONG_KEY = 'gvn_wrong_key_definitely_invalid_0000000000';

// ── Helpers ────────────────────────────────────────────────────────────────
type Color = 'green' | 'red' | 'yellow' | 'cyan' | 'reset';
const C: Record<Color, string> = {
  green: '\x1b[32m', red: '\x1b[31m', yellow: '\x1b[33m', cyan: '\x1b[36m', reset: '\x1b[0m',
};
const ok  = (msg: string) => console.log(`${C.green}  ✓${C.reset} ${msg}`);
const fail = (msg: string) => console.log(`${C.red}  ✗${C.reset} ${msg}`);
const info = (msg: string) => console.log(`${C.cyan}  ℹ${C.reset} ${msg}`);
const header = (msg: string) => console.log(`\n${C.yellow}▶ ${msg}${C.reset}`);

let passed = 0;
let failed = 0;

async function test(name: string, fn: () => Promise<void>) {
  try {
    await fn();
    passed++;
  } catch (e: unknown) {
    failed++;
    fail(`${name}: ${e instanceof Error ? e.message : String(e)}`);
  }
}

function assert(condition: boolean, message: string) {
  if (!condition) throw new Error(message);
}

async function post(path: string, body: unknown, key?: string) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (key) headers['Authorization'] = `Bearer ${key}`;
  const res = await fetch(`${BASE_URL}${path}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
  return { status: res.status, data: await res.json() };
}

const ENDPOINT = '/api/external/articles';

// ── Sample articles ────────────────────────────────────────────────────────
const slug = `test-article-${Date.now()}`;

const sampleArticles = [
  {
    locale: 'tr',
    slug: `${slug}-tr`,
    title: 'GTA VI Test Haberi — Türkçe',
    summary: 'Bu bir test makalesidir. External API üzerinden oluşturuldu.',
    body_html: '<p>GTA VI hakkında test içeriği. <strong>Bu otomatik oluşturulmuştur.</strong></p>',
    category: 'official_news',
    trust_label: 'trusted_source',
    tags: ['gta-6', 'test'],
    author_name: 'Test Bot',
    confidence_score: 0.85,
    source_quality: 'high',
    is_ai_generated: true,
    sources: [
      { source_name: 'IGN', source_url: 'https://ign.com/articles/gta-6', source_date: '2026-05-21' },
    ],
  },
  {
    locale: 'en',
    slug: `${slug}-en`,
    title: 'GTA VI Test News — English',
    summary: 'This is a test article created via the External API endpoint.',
    body_html: '<p>GTA VI test content. <strong>This was created automatically.</strong></p>',
    category: 'official_news',
    trust_label: 'trusted_source',
    tags: ['gta-6', 'test'],
    author_name: 'Test Bot',
    confidence_score: 0.85,
    source_quality: 'high',
    is_ai_generated: true,
    sources: [
      { source_name: 'IGN', source_url: 'https://ign.com/articles/gta-6', source_date: '2026-05-21' },
    ],
  },
  {
    locale: 'es',
    slug: `${slug}-es`,
    title: 'GTA VI Noticias de Prueba — Español',
    summary: 'Este es un artículo de prueba creado a través del endpoint External API.',
    body_html: '<p>Contenido de prueba de GTA VI. <strong>Creado automáticamente.</strong></p>',
    category: 'official_news',
    trust_label: 'trusted_source',
    tags: ['gta-6', 'test'],
    author_name: 'Test Bot',
    confidence_score: 0.85,
    source_quality: 'high',
    is_ai_generated: true,
    sources: [
      { source_name: 'IGN', source_url: 'https://ign.com/articles/gta-6', source_date: '2026-05-21' },
    ],
  },
  {
    locale: 'de',
    slug: `${slug}-de`,
    title: 'GTA VI Test Nachricht — Deutsch',
    summary: 'Dies ist ein Testartikel, der über den External API-Endpunkt erstellt wurde.',
    body_html: '<p>GTA VI Testinhalt. <strong>Automatisch erstellt.</strong></p>',
    category: 'official_news',
    trust_label: 'trusted_source',
    tags: ['gta-6', 'test'],
    author_name: 'Test Bot',
    confidence_score: 0.85,
    source_quality: 'high',
    is_ai_generated: true,
    sources: [
      { source_name: 'IGN', source_url: 'https://ign.com/articles/gta-6', source_date: '2026-05-21' },
    ],
  },
];

// ── Run tests ──────────────────────────────────────────────────────────────
async function main() {
  console.log(`\n${C.cyan}══════════════════════════════════════════════${C.reset}`);
  console.log(`${C.cyan}  GTAViceNews External API Test Suite${C.reset}`);
  console.log(`${C.cyan}══════════════════════════════════════════════${C.reset}`);
  info(`Base URL: ${BASE_URL}`);
  info(`Endpoint: ${ENDPOINT}`);

  // ── Test 1: No auth header ─────────────────────────────────────────────
  header('Test 1: Request without auth → expect 401');
  await test('No Authorization header returns 401', async () => {
    const { status, data } = await post(ENDPOINT, { articles: sampleArticles.slice(0, 1) });
    assert(status === 401, `Expected 401, got ${status}`);
    assert(typeof data.error === 'string', 'Error message missing');
    ok(`401 returned: "${data.error}"`);
  });

  // ── Test 2: Wrong key ──────────────────────────────────────────────────
  header('Test 2: Wrong API key → expect 401');
  await test('Wrong key returns 401', async () => {
    const { status, data } = await post(ENDPOINT, { articles: sampleArticles.slice(0, 1) }, WRONG_KEY);
    assert(status === 401, `Expected 401, got ${status}`);
    ok(`401 returned: "${data.error}"`);
  });

  // ── Test 3: Empty articles array ───────────────────────────────────────
  header('Test 3: Empty articles array → expect 400');
  await test('Empty array returns 400', async () => {
    const { status, data } = await post(ENDPOINT, { articles: [] }, VALID_KEY);
    assert(status === 400, `Expected 400, got ${status}`);
    ok(`400 returned: "${data.error}"`);
  });

  // ── Test 4: Over 10 articles ───────────────────────────────────────────
  header('Test 4: >10 articles → expect 400');
  await test('More than 10 articles returns 400', async () => {
    const tooMany = Array(11).fill(sampleArticles[0]);
    const { status, data } = await post(ENDPOINT, { articles: tooMany }, VALID_KEY);
    assert(status === 400, `Expected 400, got ${status}`);
    ok(`400 returned: "${data.error}"`);
  });

  // ── Test 5: Missing required field ────────────────────────────────────
  header('Test 5: Missing required field (title) → expect 400');
  await test('Missing title returns 400 with validation details', async () => {
    const bad = [{ ...sampleArticles[0], title: '' }];
    const { status, data } = await post(ENDPOINT, { articles: bad }, VALID_KEY);
    assert(status === 400, `Expected 400, got ${status}`);
    assert(Array.isArray(data.details), 'details array missing');
    ok(`400 returned with ${data.details.length} validation error(s)`);
  });

  // ── Test 6: Invalid category ──────────────────────────────────────────
  header('Test 6: Invalid category → expect 400');
  await test('Invalid category returns 400', async () => {
    const bad = [{ ...sampleArticles[0], category: 'invalid_cat' }];
    const { status, data } = await post(ENDPOINT, { articles: bad }, VALID_KEY);
    assert(status === 400, `Expected 400, got ${status}`);
    ok(`400 returned: ${JSON.stringify(data.details)}`);
  });

  // ── Test 7: 4-locale bulk insert (main test) ──────────────────────────
  header('Test 7: 4-locale bulk insert (TR+EN+ES+DE) → expect 201 + shared translation_group');
  let translationGroup = '';
  let insertedIds: string[] = [];

  await test('4 articles inserted with same translation_group', async () => {
    const { status, data } = await post(ENDPOINT, { articles: sampleArticles }, VALID_KEY);
    console.log('  Response:', JSON.stringify(data, null, 2).split('\n').map(l => `  ${l}`).join('\n'));
    assert(status === 201, `Expected 201, got ${status} — ${JSON.stringify(data)}`);
    assert(data.success === true, 'success should be true');
    assert(data.inserted === 4, `Expected 4 inserted, got ${data.inserted}`);
    assert(typeof data.translation_group === 'string' && data.translation_group.length === 36, 'translation_group must be a UUID');
    assert(Array.isArray(data.articles) && data.articles.length === 4, 'articles array should have 4 items');

    translationGroup = data.translation_group;
    insertedIds = data.articles.map((a: { id: string }) => a.id);

    const locales = data.articles.map((a: { locale: string }) => a.locale).sort();
    assert(JSON.stringify(locales) === JSON.stringify(['de', 'en', 'es', 'tr']), `Locales mismatch: ${locales}`);

    ok(`Inserted 4 articles, translation_group: ${translationGroup}`);
    ok(`IDs: ${insertedIds.join(', ')}`);
  });

  // ── Test 8: Sources were persisted ────────────────────────────────────
  header('Test 8: Verify article_sources were persisted in DB');
  await test('Sources stored in article_sources table', async () => {
    if (insertedIds.length === 0) throw new Error('No IDs from Test 7 — skipping');

    // Use the Supabase REST API directly to check
    const url = `${process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'https://jnzgazqzmwzijeyyuutq.supabase.co'}/rest/v1/article_sources?article_id=eq.${insertedIds[0]}&select=*`;
    const res = await fetch(url, {
      headers: {
        apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '',
        Authorization: `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ''}`,
      },
    });
    const sources = await res.json();
    assert(Array.isArray(sources) && sources.length >= 1, `Expected at least 1 source, got ${JSON.stringify(sources)}`);
    ok(`Found ${sources.length} source(s) for article ${insertedIds[0]}: ${sources.map((s: { source_name: string }) => s.source_name).join(', ')}`);
  });

  // ── Test 9: same translation_group in DB ─────────────────────────────
  header('Test 9: All 4 articles share same translation_group in DB');
  await test('translation_group UUID is consistent across all inserted rows', async () => {
    if (!translationGroup) throw new Error('No translation_group from Test 7');
    const url = `${process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'https://jnzgazqzmwzijeyyuutq.supabase.co'}/rest/v1/articles?translation_group=eq.${translationGroup}&select=id,locale,slug,translation_group&order=locale.asc`;
    const res = await fetch(url, {
      headers: {
        apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '',
        Authorization: `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ''}`,
      },
    });
    const rows = await res.json();
    assert(Array.isArray(rows) && rows.length === 4, `Expected 4 rows, got ${JSON.stringify(rows)}`);
    const allSameGroup = rows.every((r: { translation_group: string }) => r.translation_group === translationGroup);
    assert(allSameGroup, 'Not all rows have the same translation_group');
    ok(`All 4 rows confirmed in DB with translation_group: ${translationGroup}`);
    rows.forEach((r: { locale: string; slug: string; id: string }) => info(`  ${r.locale} → ${r.slug} (${r.id})`));
  });

  // ── Test 10: Admin route is now protected ─────────────────────────────
  header('Test 10: POST /api/admin/articles without auth → expect 401');
  await test('Admin articles POST now requires auth', async () => {
    const { status } = await post('/api/admin/articles', {
      locale: 'tr', slug: 'unauthorized-test', title: 'Test', summary: 'Test',
      body_html: '<p>Test</p>', category: 'official_news', trust_label: 'rumor',
      sources: [{ source_name: 'Test', source_url: 'https://test.com' }],
    });
    assert(status === 401, `Expected 401, got ${status}`);
    ok(`Admin route correctly returns 401 without auth`);
  });

  // ── Cleanup — this test inserts real rows into the live DB; remove them
  // so a test run doesn't leave fake "test article" content on a
  // freshly-reset, day-1 site.
  if (insertedIds.length > 0) {
    header('Cleanup: removing test articles inserted above');
    const url = `${process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'https://jnzgazqzmwzijeyyuutq.supabase.co'}/rest/v1/articles?id=in.(${insertedIds.join(',')})`;
    const res = await fetch(url, {
      method: 'DELETE',
      headers: {
        apikey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? '',
        Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY ?? ''}`,
      },
    });
    if (res.ok) ok(`Removed ${insertedIds.length} test article(s)`);
    else fail(`Cleanup failed (${res.status}) — remove manually: ${insertedIds.join(', ')}`);
  }

  // ── Summary ────────────────────────────────────────────────────────────
  console.log(`\n${C.cyan}══════════════════════════════════════════════${C.reset}`);
  console.log(`  Results: ${C.green}${passed} passed${C.reset} / ${failed > 0 ? C.red : C.reset}${failed} failed${C.reset}`);
  if (failed > 0) {
    console.log(`\n  ${C.red}Some tests failed. Check logs above.${C.reset}`);
    process.exit(1);
  } else {
    console.log(`\n  ${C.green}All tests passed! ✓${C.reset}`);
  }
  console.log(`${C.cyan}══════════════════════════════════════════════${C.reset}\n`);
}

main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
