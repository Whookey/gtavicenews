import './_env';
import { createAdminClient } from '../src/lib/supabase/admin';
import { writeStory } from '../src/lib/newsroom/write';

async function main() {
  const sb = createAdminClient();
  const n = Number(process.argv[2] ?? 1);
  const { data } = await sb.from('stories')
    .select('id, headline, importance, confirmation, independent_sources')
    .in('status', ['open', 'briefed'])
    .order('importance', { ascending: false })
    .limit(n);

  for (const s of data ?? []) {
    console.log(`\n>>> [${s.importance}/${s.confirmation}/${s.independent_sources}src] ${s.headline.slice(0, 70)}`);
    try {
      const r = await writeStory(s.id as string);
      console.log('   result:', r.status, r.reason ?? '', r.qcErrors?.join(' | ') ?? '');
      if (r.articleId) {
        const { data: a } = await sb.from('articles').select('title, slug, word_count, standfirst').eq('id', r.articleId).single();
        console.log('   ->', a?.title);
        console.log('   -> /' + a?.slug, `(${a?.word_count} words)`);
        console.log('   ->', a?.standfirst);
      }
    } catch (e) {
      console.log('   THREW:', e instanceof Error ? e.message : e);
    }
  }
}
main().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });
