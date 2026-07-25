/**
 * Runs ONE real pipeline pass per game key (writes to production DB).
 * Used for the initial launch content-quality review — NOT a cron replacement.
 *
 * Usage: npx tsx scripts/run-real-pipeline.ts [gameKey ...]
 *   (no args = all game keys)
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
  const { runGamePipeline } = await import('../src/lib/pipeline/run-game');
  const { GAME_CONFIGS } = await import('../src/lib/pipeline/game-config');

  const requested = process.argv.slice(2);
  const keys = (requested.length > 0 ? requested : Object.keys(GAME_CONFIGS)) as (keyof typeof GAME_CONFIGS)[];

  for (const key of keys) {
    console.log(`\n━━━━━━━━━━ ${key} ━━━━━━━━━━`);
    try {
      const result = await runGamePipeline(key);
      console.log(JSON.stringify(result, null, 2));
    } catch (err: unknown) {
      console.error(`FAILED [${key}]:`, (err as Error).message);
    }
  }
}

main().catch(err => {
  console.error('[run-real-pipeline] FAILED:', err?.message ?? err);
  process.exit(1);
});
