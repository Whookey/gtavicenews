import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

// Generic message for every failure case (unknown identifier, wrong password,
// lookup error) so the response never reveals whether a given username or
// email exists on the site.
const GENERIC_ERROR = 'Invalid email/username or password';

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const identifier = typeof body?.identifier === 'string' ? body.identifier.trim() : '';
  const password = typeof body?.password === 'string' ? body.password : '';

  if (!identifier || !password) {
    return NextResponse.json({ error: GENERIC_ERROR }, { status: 400 });
  }

  let email = identifier;

  if (!identifier.includes('@')) {
    // Username login: resolve to an email server-side via the admin client —
    // the email itself is never sent back to the browser.
    const sbAdmin = createAdminClient();
    const { data: profile } = await sbAdmin
      .from('profiles')
      .select('id')
      .ilike('username', identifier)
      .maybeSingle();

    if (!profile) {
      return NextResponse.json({ error: GENERIC_ERROR }, { status: 401 });
    }

    const { data: userData, error: userErr } = await sbAdmin.auth.admin.getUserById(profile.id);
    if (userErr || !userData.user?.email) {
      return NextResponse.json({ error: GENERIC_ERROR }, { status: 401 });
    }
    email = userData.user.email;
  }

  const sb = await createClient();
  const { data, error } = await sb.auth.signInWithPassword({ email, password });

  if (error) {
    return NextResponse.json({ error: GENERIC_ERROR }, { status: 401 });
  }

  // Enforce confirmation here rather than relying on the project's "Confirm
  // email" toggle alone. Supabase happily issues a session for an unconfirmed
  // account whenever that setting is off, so this keeps the rule true in the
  // application regardless of how the dashboard is configured. Unlike the
  // generic failure above, this one is specific on purpose — the account is
  // already proven to exist by a correct password, so there is nothing left
  // to leak, and the user needs to know a resend will help.
  if (!data.user?.email_confirmed_at) {
    await sb.auth.signOut();
    return NextResponse.json({ error: 'email_not_confirmed' }, { status: 403 });
  }

  return NextResponse.json({ ok: true });
}
