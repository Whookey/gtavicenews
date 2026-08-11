import fs from 'fs';
import { createClient } from '@supabase/supabase-js';

for (const line of fs.readFileSync('.env.local', 'utf-8').split(/\r?\n/)) {
  const m = line.match(/^([^#=]+)=(.*)$/);
  if (m) process.env[m[1].trim()] = m[2].trim();
}

const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: { persistSession: false },
});

const EMAIL = `flowtest_${Date.now()}@example.com`;
const USERNAME = `flowtest${Date.now() % 100000}`;

async function main() {
  console.log('1. generateLink(signup) for', EMAIL);
  const { data: link, error } = await admin.auth.admin.generateLink({
    type: 'signup',
    email: EMAIL,
    password: 'TestPassword123!',
    options: { data: { username: USERNAME, display_name: 'Flow Test' } },
  });
  if (error) throw new Error('generateLink failed: ' + error.message);
  console.log('   token_hash present:', Boolean(link.properties?.hashed_token));
  console.log('   user id:', link.user?.id);
  console.log('   email_confirmed_at at creation:', link.user?.email_confirmed_at ?? '(null = confirmation REQUIRED)');

  console.log('\n2. profile row auto-created by handle_new_user trigger?');
  const { data: prof } = await admin.from('profiles').select('username, display_name').eq('id', link.user!.id).maybeSingle();
  console.log('   profile:', JSON.stringify(prof));

  console.log('\n3. can an UNCONFIRMED user sign in with the anon client?');
  const anon = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false },
  });
  const { data: signIn, error: signErr } = await anon.auth.signInWithPassword({ email: EMAIL, password: 'TestPassword123!' });
  if (signErr) {
    console.log('   BLOCKED by Supabase:', signErr.message);
  } else {
    console.log('   ALLOWED by Supabase. email_confirmed_at =', signIn.user?.email_confirmed_at ?? 'null');
    console.log('   -> our /api/auth/login check is what blocks this case.');
  }

  console.log('\n4. redeem the token via verifyOtp (what /auth/callback does)');
  const verifier = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false },
  });
  const { data: v, error: vErr } = await verifier.auth.verifyOtp({
    token_hash: link.properties!.hashed_token,
    type: 'signup',
  });
  if (vErr) console.log('   verifyOtp FAILED:', vErr.message);
  else console.log('   verifyOtp OK. session:', Boolean(v.session), '| confirmed:', v.user?.email_confirmed_at ?? 'null');

  console.log('\n5. cleanup');
  await admin.auth.admin.deleteUser(link.user!.id);
  console.log('   test user deleted');
}

main().catch(e => { console.error('FAILED:', e.message); process.exit(1); });
