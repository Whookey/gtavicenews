import fs from 'fs';
import { createClient } from '@supabase/supabase-js';

for (const line of fs.readFileSync('.env.local', 'utf-8').split(/\r?\n/)) {
  const m = line.match(/^([^#=]+)=(.*)$/);
  if (m) process.env[m[1].trim()] = m[2].trim();
}

const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: { persistSession: false },
});

async function main() {
  console.log(`Now: ${new Date().toISOString()}\n`);

  // NB: pipeline_runs timestamps its rows with started_at, not created_at —
  // ordering by a column that doesn't exist makes PostgREST return nothing,
  // which silently looked like "no runs at all" the first time this ran.
  const { data: runs, error: runsErr } = await sb
    .from('pipeline_runs')
    .select('id, game_key, status, started_at, articles_found, auto_published, error_message')
    .order('started_at', { ascending: false })
    .limit(12);

  if (runsErr) console.error('runs query error:', runsErr.message);
  console.log('Recent pipeline runs:');
  for (const r of runs ?? []) {
    const age = ((Date.now() - new Date(r.started_at as string).getTime()) / 3600000).toFixed(1);
    console.log(`  ${r.started_at}  (${age}h ago)  ${r.game_key}  status=${r.status}  found=${r.articles_found} published=${r.auto_published}`);
    if (r.error_message) console.log(`      error: ${String(r.error_message).slice(0, 300)}`);
  }

  const { data: latestArticles } = await sb
    .from('articles')
    .select('created_at, locale, game_key, title')
    .order('created_at', { ascending: false })
    .limit(5);

  console.log('\nMost recent articles:');
  for (const a of latestArticles ?? []) {
    const age = ((Date.now() - new Date(a.created_at as string).getTime()) / 86400000).toFixed(1);
    console.log(`  ${a.created_at}  (${age}d ago)  [${a.locale}] ${String(a.title).slice(0, 60)}`);
  }

  const { count: totalArticles } = await sb.from('articles').select('id', { count: 'exact', head: true });
  const { count: totalThreads } = await sb.from('forum_threads').select('id', { count: 'exact', head: true });
  console.log(`\nTotals: ${totalArticles} articles, ${totalThreads} forum threads`);

  const { data: cfg } = await sb.from('pipeline_config').select('*').maybeSingle();
  console.log('\nPipeline config:', JSON.stringify(cfg));
}

main().catch(err => { console.error(err); process.exit(1); });
