import fs from 'fs';
import { createClient } from '@supabase/supabase-js';

for (const line of fs.readFileSync('.env.local', 'utf-8').split(/\r?\n/)) {
  const m = line.match(/^([^#=]+)=(.*)$/);
  if (m) process.env[m[1].trim()] = m[2].trim();
}

const SITE = 'http://localhost:3000';
const URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const admin = createClient(URL, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });

const results: { step: string; ok: boolean; detail?: string }[] = [];
function report(step: string, ok: boolean, detail?: string) {
  results.push({ step, ok, detail });
  console.log(`${ok ? '✅' : '❌'} ${step}${detail ? ' — ' + detail : ''}`);
}

const stamp = Date.now().toString(36);
const userA = { email: `e2e-a-${stamp}@example.com`, password: 'TestPass123!', username: `e2ea${stamp}` };
const userB = { email: `e2e-b-${stamp}@example.com`, password: 'TestPass123!', username: `e2eb${stamp}` };

let threadId = '';
let categoryId = '';
let categorySlug = '';
let theoryId = '';
let userAId = '';
let userBId = '';

function parseCookies(setCookieHeaders: string[]): string {
  return setCookieHeaders.map(c => c.split(';')[0]).join('; ');
}

async function main() {
  // ── 1. Registration (mirrors AuthForm.tsx's client-side signUp) ──────────
  const sbAnonA = createClient(URL, ANON, { auth: { persistSession: false } });
  const signUpA = await sbAnonA.auth.signUp({
    email: userA.email,
    password: userA.password,
    options: { data: { username: userA.username, display_name: 'E2E Tester A' } },
  });
  report('Register user A', !signUpA.error && !!signUpA.data.user, signUpA.error?.message);
  report('Auto-confirm active (session returned immediately, no email needed)', !!signUpA.data.session);
  userAId = signUpA.data.user?.id ?? '';

  const sbAnonB = createClient(URL, ANON, { auth: { persistSession: false } });
  const signUpB = await sbAnonB.auth.signUp({
    email: userB.email,
    password: userB.password,
    options: { data: { username: userB.username, display_name: 'E2E Tester B' } },
  });
  report('Register user B', !signUpB.error && !!signUpB.data.user, signUpB.error?.message);
  userBId = signUpB.data.user?.id ?? '';

  // Profile row created by the handle_new_user trigger?
  const { data: profileA } = await admin.from('profiles').select('id, username').eq('id', userAId).maybeSingle();
  report('Profile auto-created for user A via DB trigger', !!profileA && profileA.username === userA.username);

  // ── 2. Login via the real /api/auth/login route, using USERNAME not email ─
  const loginRes = await fetch(`${SITE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier: userA.username, password: userA.password }),
  });
  const setCookie = loginRes.headers.getSetCookie?.() ?? [];
  const cookieHeader = parseCookies(setCookie);
  report('Login with username (not email) via /api/auth/login', loginRes.ok, `status=${loginRes.status}`);

  // ── 3. Share: create a forum thread via the real /api/forum/threads route ─
  const { data: cat } = await admin.from('forum_categories').select('id, slug').eq('slug', 'general').maybeSingle();
  categoryId = cat?.id ?? '';
  categorySlug = cat?.slug ?? 'general';
  report('Found a forum category to post into', !!categoryId, categorySlug);

  const threadRes = await fetch(`${SITE}/api/forum/threads`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookieHeader },
    body: JSON.stringify({
      categoryId,
      locale: 'en',
      title: `E2E test thread ${stamp}`,
      bodyHtml: '<p>This is an end-to-end test post.</p>',
      tags: ['e2e-test'],
    }),
  });
  const threadJson = await threadRes.json().catch(() => ({}));
  threadId = threadJson.threadId ?? threadJson.id ?? '';
  report('Create thread (share) via authenticated API call', threadRes.ok && !!threadId, JSON.stringify(threadJson));

  // ── 4. Read: fetch the thread back as an anonymous visitor ────────────────
  const sbAnonRead = createClient(URL, ANON, { auth: { persistSession: false } });
  const { data: readThread } = await sbAnonRead
    .from('forum_threads')
    .select('id, title, locale, author_id')
    .eq('id', threadId)
    .maybeSingle();
  report('Read the new thread back (anonymous)', readThread?.title === `E2E test thread ${stamp}`);

  // ── 5. Comment: user A replies to their own thread, using the direct-client
  //      pattern ReplyEditor.tsx actually uses (RLS-protected insert) ───────
  await sbAnonA.auth.setSession({
    access_token: signUpA.data.session!.access_token,
    refresh_token: signUpA.data.session!.refresh_token,
  });
  const { error: replyErr, data: replyRow } = await sbAnonA
    .from('forum_replies')
    .insert({ thread_id: threadId, author_id: userAId, body_html: '<p>E2E test reply from user A.</p>' })
    .select('id')
    .single();
  report('Post a reply/comment (as user A, RLS-protected)', !replyErr && !!replyRow, replyErr?.message);
  const replyId = replyRow?.id ?? '';

  // ── 6. View others' comments: user B reads the thread's replies ───────────
  await sbAnonB.auth.setSession({
    access_token: signUpB.data.session!.access_token,
    refresh_token: signUpB.data.session!.refresh_token,
  });
  const { data: repliesSeenByB } = await sbAnonB
    .from('forum_replies')
    .select('id, body_html, author_id')
    .eq('thread_id', threadId);
  report(
    "View another user's comment (user B reads user A's reply)",
    (repliesSeenByB ?? []).some(r => r.id === replyId),
  );

  // ── 7. Like: user B upvotes the thread and the reply ───────────────────────
  const { error: threadVoteErr } = await sbAnonB
    .from('thread_votes')
    .upsert({ thread_id: threadId, user_id: userBId, value: 1 }, { onConflict: 'user_id,thread_id' });
  report('Upvote the thread (as user B)', !threadVoteErr, threadVoteErr?.message);

  const { error: replyVoteErr } = await sbAnonB
    .from('reply_votes')
    .upsert({ reply_id: replyId, user_id: userBId, value: 1 }, { onConflict: 'user_id,reply_id' });
  report('Upvote the reply/comment (as user B)', !replyVoteErr, replyVoteErr?.message);

  // Give triggers a moment, then confirm counters actually updated.
  await new Promise(r => setTimeout(r, 800));
  const { data: threadAfter } = await admin
    .from('forum_threads')
    .select('vote_score, reply_count')
    .eq('id', threadId)
    .single();
  report('Thread vote_score/reply_count updated by DB triggers', threadAfter?.vote_score === 1 && threadAfter?.reply_count === 1,
    JSON.stringify(threadAfter));

  const { data: replyAfter } = await admin.from('forum_replies').select('vote_score').eq('id', replyId).single();
  report('Reply vote_score updated by DB trigger', replyAfter?.vote_score === 1, JSON.stringify(replyAfter));

  // ── 8. Share a theory too, via /api/theories ───────────────────────────────
  const theoryRes = await fetch(`${SITE}/api/theories`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookieHeader },
    body: JSON.stringify({
      locale: 'en',
      title: `E2E test theory ${stamp}`,
      summary: 'An end-to-end test theory summary.',
      bodyHtml: '<p>E2E test theory body.</p>',
      tags: ['e2e-test'],
    }),
  });
  const theoryJson = await theoryRes.json().catch(() => ({}));
  theoryId = theoryJson.theoryId ?? '';
  report('Create a theory (share) via authenticated API call', theoryRes.ok && !!theoryId, JSON.stringify(theoryJson));

  // ── Summary ─────────────────────────────────────────────────────────────
  const failed = results.filter(r => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed.`);
  if (failed.length) console.log('FAILED:', failed.map(f => f.step).join(', '));

  // ── Cleanup ─────────────────────────────────────────────────────────────
  if (threadId) await admin.from('forum_threads').delete().eq('id', threadId);
  if (theoryId) await admin.from('theories').delete().eq('id', theoryId);
  if (userAId) await admin.auth.admin.deleteUser(userAId);
  if (userBId) await admin.auth.admin.deleteUser(userBId);
  console.log('Cleanup done.');
}

main().catch(err => {
  console.error('E2E script crashed:', err);
  process.exit(1);
});
