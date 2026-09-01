import './_env';
import { monitorSources } from '../src/lib/newsroom/monitor';

const force = process.argv.includes('--force');
monitorSources({ force })
  .then(r => { console.log('monitor result:', r); process.exit(0); })
  .catch(e => { console.error('monitor failed:', e); process.exit(1); });
