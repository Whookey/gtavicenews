import './_env';
import { createAdminClient } from '../src/lib/supabase/admin';
import { retrieveAll } from '../src/lib/newsroom/retrieve';

async function main() {
  const sb = createAdminClient();
  const { data: stories } = await sb.from('stories')
    .select('id, headline').order('importance', { ascending: false }).limit(4);
  for (const story of stories ?? []) {
    const { data: sigs } = await sb.from('signals').select('url').eq('story_id', story.id);
    const results = await retrieveAll((sigs ?? []).map(s => s.url as string));
    const ok = results.filter(r => r.ok);
    console.log(`\n"${story.headline.slice(0, 60)}" -> ${ok.length}/${results.length} readable`);
    for (const r of results) console.log(`   ${r.ok ? 'OK  ' : 'skip'} ${r.publisher.padEnd(24)} ${r.ok ? r.text.length + ' chars' : r.error}`);
  }
}
main().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });
