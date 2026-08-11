/**
 * Audits the admin panel end to end against a running local build:
 *   1. every /admin page must redirect an anonymous visitor to the login page
 *   2. every /admin API must reject an anonymous caller
 *   3. logged in as the real admin, every page must render (200, no error)
 *   4. every admin API must return sane data
 */
import fs from 'fs';

for (const line of fs.readFileSync('.env.local', 'utf-8').split(/\r?\n/)) {
  const m = line.match(/^([^#=]+)=(.*)$/);
  if (m) process.env[m[1].trim()] = m[2].trim();
}

const BASE = 'http://localhost:3000';
const ADMIN_USER = 'whookey';
const ADMIN_PASS = 'karakartal81';

const PAGES = [
  '/admin',
  '/admin/pending',
  '/admin/articles',
  '/admin/articles/new',
  '/admin/guides',
  '/admin/guides/new',
  '/admin/forum',
  '/admin/pipeline',
];

const APIS = [
  '/api/admin/articles?limit=1',
  '/api/admin/guides?limit=1',
  '/api/admin/config',
  '/api/cron/status',
];

const results: { step: string; ok: boolean; detail?: string }[] = [];
function check(step: string, ok: boolean, detail?: string) {
  results.push({ step, ok, detail });
  console.log(`${ok ? '✅' : '❌'} ${step}${detail ? '  — ' + detail : ''}`);
}

async function main() {
  // ── 1. Anonymous must be bounced off every admin page ────────────────────
  console.log('\n── Anonymous access (should be blocked) ──');
  for (const p of PAGES) {
    const res = await fetch(BASE + p, { redirect: 'manual' });
    const loc = res.headers.get('location') ?? '';
    const blocked = res.status === 307 || res.status === 302
      ? loc.includes('/admin/login')
      : false;
    check(`anon ${p} -> redirected to login`, blocked, `status=${res.status} loc=${loc || '-'}`);
  }

  // ── 2. Log in as the real admin ──────────────────────────────────────────
  console.log('\n── Admin login ──');
  const login = await fetch(`${BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier: ADMIN_USER, password: ADMIN_PASS }),
  });
  const cookie = (login.headers.getSetCookie?.() ?? []).map(c => c.split(';')[0]).join('; ');
  check(`login as ${ADMIN_USER}`, login.ok && !!cookie, `status=${login.status}`);

  // ── 3. Every admin page must render for the admin ────────────────────────
  console.log('\n── Admin pages (authenticated) ──');
  for (const p of PAGES) {
    const res = await fetch(BASE + p, { headers: { Cookie: cookie }, redirect: 'manual' });
    const html = res.status === 200 ? await res.text() : '';
    const hasError = /Application error|Internal Server Error|__NEXT_ERROR/.test(html);
    check(`admin ${p}`, res.status === 200 && !hasError, `status=${res.status}${hasError ? ' RENDER-ERROR' : ''}`);
  }

  // ── 4. Admin APIs ────────────────────────────────────────────────────────
  console.log('\n── Admin APIs (authenticated) ──');
  for (const a of APIS) {
    const res = await fetch(BASE + a, { headers: { Cookie: cookie } });
    let body = '';
    try { body = JSON.stringify(await res.json()).slice(0, 120); } catch { body = '(non-JSON)'; }
    check(`GET ${a}`, res.ok, `status=${res.status} ${body}`);
  }

  // ── 5. Write-protection: anonymous must not be able to mutate ────────────
  console.log('\n── Anonymous write attempts (should be rejected) ──');
  const anonPost = await fetch(`${BASE}/api/admin/articles`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'hack', locale: 'en' }),
  });
  check('anon POST /api/admin/articles rejected', anonPost.status === 401 || anonPost.status === 403, `status=${anonPost.status}`);

  const anonPipeline = await fetch(`${BASE}/api/admin/pipeline/trigger`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ gameKey: 'gta6' }),
  });
  check('anon POST /api/admin/pipeline/trigger rejected', anonPipeline.status === 401 || anonPipeline.status === 403, `status=${anonPipeline.status}`);

  const failed = results.filter(r => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed.`);
  if (failed.length) {
    console.log('FAILED:');
    for (const f of failed) console.log(`  - ${f.step}  (${f.detail})`);
  }
}

main().catch(err => { console.error(err); process.exit(1); });
