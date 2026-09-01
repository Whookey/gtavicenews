import './_env';
import { clusterSignals } from '../src/lib/newsroom/cluster';

clusterSignals()
  .then(r => { console.log('cluster result:', r); process.exit(0); })
  .catch(e => { console.error('cluster failed:', e); process.exit(1); });
