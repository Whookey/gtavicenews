import fs from 'fs';
import { createClient } from '@supabase/supabase-js';

for (const line of fs.readFileSync('.env.local', 'utf-8').split(/\r?\n/)) {
  const m = line.match(/^([^#=]+)=(.*)$/);
  if (m) process.env[m[1].trim()] = m[2].trim();
}
const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: { persistSession: false },
});

function words(html: string) {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean).length;
}

async function main() {
  const { data: arts } = await sb
    .from('articles')
    .select('id, locale, slug, title, body_html, status, created_at, category')
    .order('created_at', { ascending: false });

  const pub = (arts ?? []).filter(a => a.status === 'published');
  console.log(`Articles: ${arts?.length} total, ${pub.length} published`);

  const byLocale: Record<string, number[]> = {};
  for (const a of pub) {
    const w = words(String(a.body_html ?? ''));
    (byLocale[a.locale] ??= []).push(w);
  }
  console.log('\nPublished by locale (word counts):');
  for (const [loc, ws] of Object.entries(byLocale)) {
    const avg = Math.round(ws.reduce((s, n) => s + n, 0) / ws.length);
    const thin = ws.filter(w => w < 600).length;
    console.log(`  ${loc}: ${ws.length} articles, avg ${avg}w, min ${Math.min(...ws)}w, max ${Math.max(...ws)}w, ${thin} under 600w`);
  }

  console.log('\nThinnest 10 published:');
  for (const a of pub.map(a => ({ ...a, w: words(String(a.body_html ?? '')) })).sort((x, y) => x.w - y.w).slice(0, 10)) {
    console.log(`  ${a.w}w  [${a.locale}] ${String(a.title).slice(0, 62)}`);
  }

  const { data: guides } = await sb.from('guides').select('id, locale, title, body_html, status');
  const gpub = (guides ?? []).filter(g => g.status === 'published');
  console.log(`\nGuides: ${guides?.length} total, ${gpub.length} published`);
  if (gpub.length) {
    const gw = gpub.map(g => words(String(g.body_html ?? '')));
    console.log(`  avg ${Math.round(gw.reduce((s, n) => s + n, 0) / gw.length)}w, min ${Math.min(...gw)}w`);
  }

  const { count: threads } = await sb.from('forum_threads').select('id', { count: 'exact', head: true });
  const { count: theories } = await sb.from('theories').select('id', { count: 'exact', head: true });
  const { count: profiles } = await sb.from('profiles').select('id', { count: 'exact', head: true });
  console.log(`\nCommunity: ${threads} threads, ${theories} theories, ${profiles} profiles`);

  // Duplicate titles across locales = thin/duplicate content signal
  const titles = new Map<string, number>();
  for (const a of pub) titles.set(String(a.title), (titles.get(String(a.title)) ?? 0) + 1);
  const dupes = [...titles.entries()].filter(([, n]) => n > 1);
  console.log(`\nDuplicate published titles: ${dupes.length}`);
  for (const [t, n] of dupes.slice(0, 5)) console.log(`  x${n}  ${t.slice(0, 60)}`);
}

main().catch(e => { console.error(e); process.exit(1); });
