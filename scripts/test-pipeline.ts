/**
 * Dry-run test for the AI pipeline.
 * Researches and writes ONE topic; prints results without writing to the DB.
 *
 * Usage:  npx tsx scripts/test-pipeline.ts ["optional topic"]
 * Requires GEMINI_API_KEY in .env.local (free key: aistudio.google.com/apikey)
 */

import { readFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

// Load .env.local manually (no Next.js runtime here)
const here = dirname(fileURLToPath(import.meta.url));
const envPath = resolve(here, '..', '.env.local');
for (const line of readFileSync(envPath, 'utf8').split(/\r?\n/)) {
  const m = line.match(/^([A-Z_][A-Z0-9_]*)=(.*)$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim();
}

async function main() {
  const { researchTopic } = await import('../src/lib/pipeline/research');
  const { GAME_CONFIGS } = await import('../src/lib/pipeline/game-config');

  const topic = process.argv[2] ?? 'GTA 6 release November 19 2026 latest news';

  console.log(`\n━━ Pipeline dry run ━━`);
  console.log(`Research model: ${process.env.PIPELINE_SEARCH_MODEL ?? 'gemini-2.5-flash'}`);
  console.log(`Writer model:   ${process.env.PIPELINE_MODEL ?? 'gemini-2.5-flash'}`);
  console.log(`Topic:  "${topic}"\n`);

  const started = Date.now();
  const result = await researchTopic(topic, GAME_CONFIGS.gta6.systemPrompt);
  const seconds = ((Date.now() - started) / 1000).toFixed(0);

  console.log(`\n━━ Done in ${seconds}s — ${result.inputTokens} in / ${result.outputTokens} out tokens ━━\n`);
  console.log(`Articles: ${result.output.articles.length}`);

  for (const a of result.output.articles) {
    const words = a.body_html.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
    console.log(`\n[${a.locale}] ${a.title}`);
    console.log(`  category=${a.category} trust=${a.trust_label} confidence=${a.confidence_score} quality=${a.source_quality}`);
    console.log(`  words=${words} sources=${a.sources.length} cover=${a.cover_image_url ?? 'none'}`);
    console.log(`  summary: ${a.summary}`);
    for (const s of a.sources) console.log(`    - ${s.source_name} (${s.source_date ?? 'n/a'}): ${s.source_url}`);
  }

  if (result.output.articles.length === 0) {
    console.log('(NO_STORY — nothing credible found for this topic)');
  }
}

main().catch(err => {
  console.error('\n[test-pipeline] FAILED:', err?.message ?? err);
  process.exit(1);
});
