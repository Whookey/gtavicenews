import './_env';
import { runCycle, runWorker } from '../src/lib/newsroom/orchestrator';

async function main() {
  const cmd = process.argv[2] ?? 'cycle';
  if (cmd === 'cycle') console.log(JSON.stringify(await runCycle({ force: process.argv.includes('--force') }), null, 2));
  else if (cmd === 'worker') console.log(JSON.stringify(await runWorker({ limit: Number(process.argv[3] ?? 4), budgetMs: 10 * 60_000 }), null, 2));
  else console.error('usage: newsroom.ts [cycle|worker]');
}
main().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });
