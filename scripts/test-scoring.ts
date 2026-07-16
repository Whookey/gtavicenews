/**
 * Fixture-based assertions for the deterministic image relevance scorer
 * and the duplicate-content body-similarity function — both buildable and
 * testable without any live AI call.
 *
 * Usage: npx tsx scripts/test-scoring.ts
 */

import { scoreImageCandidate } from '../src/lib/pipeline/image-relevance';
import { titleSimilarity, normalizeBodyForHash } from '../src/lib/pipeline/publisher';

let passed = 0;
let failed = 0;

function assert(name: string, condition: boolean, detail: string) {
  if (condition) {
    console.log(`  OK   ${name}`);
    passed++;
  } else {
    console.log(`  FAIL ${name} — ${detail}`);
    failed++;
  }
}

// Small, stable, hotlink-friendly fixture images.
const WIKI_IMAGE = 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6a/Miami_Skyline.png/320px-Miami_Skyline.png';
const UNSPLASH_IMAGE = 'https://images.unsplash.com/photo-1503891450247-ee5f8ec46dc3?auto=format&fit=crop&w=1200&q=80';
const BROKEN_IMAGE = 'https://this-domain-does-not-exist-gtavicenews-test.invalid/broken.jpg';

async function main() {
  console.log('\n━━ Image relevance scoring ━━\n');

  // 1. Obviously relevant candidate scores meaningfully higher than an obviously irrelevant one.
  const articleText = 'Rockstar confirms Vice City police system improvements with new pursuit AI and patrol vehicles.';
  const articleKeywords = ['police', 'vice-city', 'pursuit'];

  const relevant = await scoreImageCandidate(
    { url: WIKI_IMAGE, title: 'Police pursuit vehicle Vice City patrol', sourceType: 'wikipedia', sourceDomain: 'wikimedia.org' },
    articleText, articleKeywords, new Set(),
  );
  const irrelevant = await scoreImageCandidate(
    { url: UNSPLASH_IMAGE, title: 'Mountain landscape sunset hiking trail', sourceType: 'stock_pool', sourceDomain: 'unsplash.com' },
    articleText, articleKeywords, new Set(),
  );
  assert(
    'relevant candidate scores higher than irrelevant one',
    relevant.score > irrelevant.score,
    `relevant=${relevant.score} irrelevant=${irrelevant.score}`,
  );
  assert('relevant candidate has non-zero topic relevance', relevant.breakdown.topicRelevance > 0, `got ${relevant.breakdown.topicRelevance}`);

  // 2. Novelty: same image hash seen before scores 0 novelty; unseen scores 100.
  const first = await scoreImageCandidate(
    { url: UNSPLASH_IMAGE, title: 'Test image', sourceType: 'stock_pool', sourceDomain: 'unsplash.com' },
    'irrelevant text', [], new Set(),
  );
  const seenAgain = await scoreImageCandidate(
    { url: UNSPLASH_IMAGE, title: 'Test image', sourceType: 'stock_pool', sourceDomain: 'unsplash.com' },
    'irrelevant text', [], new Set([first.contentHash]),
  );
  assert('unseen image gets full novelty', first.breakdown.novelty === 100, `got ${first.breakdown.novelty}`);
  assert('previously-used image hash gets zero novelty (reuse prevention)', seenAgain.breakdown.novelty === 0, `got ${seenAgain.breakdown.novelty}`);
  assert('same URL produces the same content hash', first.contentHash === seenAgain.contentHash, `${first.contentHash} vs ${seenAgain.contentHash}`);

  // 3. Unreachable image degrades gracefully (score computed, doesn't throw).
  // Quality's URL-pattern/domain-trust signals are independent of reachability
  // by design (publisher.ts's separate isImageReachable() is the hard gate for
  // that) — but novelty, which depends on actually fetching the bytes, must
  // zero out and the call must not throw.
  const unreachable = await scoreImageCandidate(
    { url: BROKEN_IMAGE, title: 'Broken image', sourceType: 'unknown', sourceDomain: 'invalid' },
    articleText, articleKeywords, new Set(),
  );
  assert('unreachable image resolves without throwing', typeof unreachable.score === 'number', JSON.stringify(unreachable.breakdown));
  assert('unreachable image gets zero novelty (fetch failed)', unreachable.breakdown.novelty === 0, `got ${unreachable.breakdown.novelty}`);
  assert('unreachable image has no content hash', unreachable.contentHash === '', `got "${unreachable.contentHash}"`);

  // 4. Trusted domain (Wikipedia) scores higher quality than unknown domain, all else equal.
  const trusted = await scoreImageCandidate(
    { url: WIKI_IMAGE, title: 'x', sourceType: 'wikipedia', sourceDomain: 'en.wikipedia.org' },
    'x', [], new Set(),
  );
  assert('trusted domain (wikipedia) scores quality > 0', trusted.breakdown.quality > 0, `got ${trusted.breakdown.quality}`);

  console.log('\n━━ Duplicate-content body similarity ━━\n');

  // 5. Exact duplicate (after normalization) should be maximally similar.
  const bodyA = '<p>Rockstar Games confirmed the Vice City map today with a new trailer.</p>';
  const bodyB = '<p>Rockstar Games confirmed the Vice City map today with a new trailer.</p>';
  const simExact = titleSimilarity(normalizeBodyForHash(bodyA), normalizeBodyForHash(bodyB));
  assert('exact duplicate body scores 1.0 similarity', simExact === 1, `got ${simExact}`);

  // 6. Near-duplicate (same facts, reworded) should score above the 0.4 dedup threshold.
  const bodyC = '<p>Today, Rockstar Games officially confirmed the new Vice City map in a fresh trailer release.</p>';
  const simNear = titleSimilarity(normalizeBodyForHash(bodyA), normalizeBodyForHash(bodyC));
  assert('near-duplicate body (reworded) scores above 0.4 threshold', simNear >= 0.4, `got ${simNear}`);

  // 7. Unrelated bodies should score well below the threshold.
  const bodyD = '<p>GTA San Andreas speedrun world record broken by community player this weekend.</p>';
  const simUnrelated = titleSimilarity(normalizeBodyForHash(bodyA), normalizeBodyForHash(bodyD));
  assert('unrelated body scores below 0.4 threshold', simUnrelated < 0.4, `got ${simUnrelated}`);

  console.log(`\n━━ ${failed === 0 ? 'ALL TESTS PASSED' : `${failed} TEST(S) FAILED`} (${passed} passed) ━━\n`);
  if (failed > 0) process.exit(1);
}

main().catch(err => {
  console.error('[test-scoring] FAILED:', err?.message ?? err);
  process.exit(1);
});
