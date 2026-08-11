import { createClient } from '@supabase/supabase-js';
import WebSocketImpl from 'ws';

// supabase-js always constructs a Realtime client, and that constructor
// throws on any Node runtime without a global WebSocket ("Node.js 20
// detected without native WebSocket support" — native WebSocket only landed
// in Node 22). That killed the scheduled pipeline worker on Netlify for 17
// days, invisibly, because a background function returns 202 to its caller
// before its handler ever runs.
//
// Supplying a transport explicitly makes this work on any Node version
// rather than depending on the deploy target's runtime. Nothing here
// subscribes to Realtime — this exists purely to stop the constructor from
// throwing. Prefer a native global when there is one so we don't ship `ws`
// behaviour on runtimes that already have the real thing.
const realtimeTransport = typeof globalThis.WebSocket !== 'undefined'
  ? globalThis.WebSocket
  : WebSocketImpl;

/**
 * Service-role client — server-side only, never expose to the browser.
 * Bypasses RLS. Use only in API routes, server actions, and the pipeline.
 * (Safe to import `ws` here: every caller of this module is server-side —
 * it requires SUPABASE_SERVICE_ROLE_KEY. The browser client lives in
 * ./client.ts and is untouched.)
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error('Missing Supabase admin credentials');
  }

  return createClient(url, key, {
    auth: { persistSession: false },
    realtime: { transport: realtimeTransport as never },
  });
}
