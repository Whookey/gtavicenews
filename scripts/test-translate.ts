import './_env';
import { createAdminClient } from '../src/lib/supabase/admin';
import { translateArticle } from '../src/lib/newsroom/translate';

async function main() {
  const sb = createAdminClient();
  const { data } = await sb.from('articles').select('id, title')
    .eq('locale', 'en').eq('author_name', 'GTAViceNews Newsroom')
    .order('created_at', { ascending: false }).limit(1).single();
  console.log('translating:', data!.title);
  const r = await translateArticle(data!.id as string);
  console.log(JSON.stringify(r, null, 2));
  const { data: rows } = await sb.from('articles')
    .select('locale, title, slug, word_count')
    .eq('translation_group', (await sb.from('articles').select('translation_group').eq('id', data!.id).single()).data!.translation_group);
  for (const row of rows ?? []) console.log(`  ${row.locale}  ${row.word_count}w  ${row.title}`);
}
main().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });
