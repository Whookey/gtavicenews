import fs from 'fs';
import { createClient } from '@supabase/supabase-js';
for (const line of fs.readFileSync('.env.local', 'utf-8').split(/\r?\n/)) {
  const m = line.match(/^([^#=]+)=(.*)$/);
  if (m) process.env[m[1].trim()] = m[2].trim();
}
const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });

// Every query checks .error explicitly. The previous audit did not, so a bad
// column name came back as an empty array and read as "the table is empty".
async function count(table: string, filters: Record<string, string> = {}) {
  let q = sb.from(table).select('id', { count: 'exact', head: true });
  for (const [k, v] of Object.entries(filters)) q = q.eq(k, v);
  const { count: c, error } = await q;
  if (error) return `ERROR: ${error.message}`;
  return String(c);
}

async function main() {
  console.log('articles(published):', await count('articles', { status: 'published' }));
  console.log('guides(all)        :', await count('guides'));
  console.log('guides(published)  :', await count('guides', { status: 'published' }));
  console.log('forum_threads      :', await count('forum_threads'));
  console.log('forum_replies      :', await count('forum_replies'));
  console.log('theories           :', await count('theories'));
  console.log('polls              :', await count('polls'));
  console.log('profiles           :', await count('profiles'));

  console.log('\nPer-locale:');
  for (const loc of ['en', 'tr', 'es', 'de']) {
    console.log(`  ${loc}: articles=${await count('articles', { locale: loc, status: 'published' })}` +
      ` guides=${await count('guides', { locale: loc, status: 'published' })}` +
      ` threads=${await count('forum_threads', { locale: loc })}` +
      ` theories=${await count('theories', { locale: loc })}`);
  }

  // What columns do guides/forum_threads actually have?
  const { data: g } = await sb.from('guides').select('*').limit(1);
  console.log('\nguides columns:', g?.[0] ? Object.keys(g[0]).join(', ') : '(no rows)');
  const { data: th } = await sb.from('forum_threads').select('*').limit(1);
  console.log('forum_threads columns:', th?.[0] ? Object.keys(th[0]).join(', ') : '(no rows)');
}
main().catch(e => { console.error(e); process.exit(1); });
