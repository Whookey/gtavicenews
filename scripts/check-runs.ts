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
  const { count, error } = await sb.from('pipeline_runs').select('*', { count: 'exact', head: true });
  console.log('pipeline_runs count:', count, error?.message ?? '');

  const { data, error: e2 } = await sb.from('pipeline_runs').select('*').limit(3);
  console.log('sample rows:', JSON.stringify(data), e2?.message ?? '');

  // Compare with the pipeline_run_id values actually stamped on articles.
  const { data: arts } = await sb
    .from('articles')
    .select('pipeline_run_id, created_at')
    .order('created_at', { ascending: false })
    .limit(3);
  console.log('article pipeline_run_id values:', JSON.stringify(arts));
}

main().catch(e => { console.error(e); process.exit(1); });
