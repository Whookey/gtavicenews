import './_env';
import { createAdminClient } from '../src/lib/supabase/admin';
import { clusterSignals } from '../src/lib/newsroom/cluster';

async function main() {
  const sb = createAdminClient();
  const { data } = await sb.from('stories').select('id').eq('status', 'open');
  const ids = (data ?? []).map(s => s.id as string);
  if (ids.length) {
    await sb.from('signals').update({ story_id: null, state: 'new' }).in('story_id', ids);
    await sb.from('stories').delete().in('id', ids);
  }
  console.log(`reset ${ids.length} open stories`);
  console.log(await clusterSignals(300));
}
main().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });
