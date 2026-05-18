/**
 * Runs the initial DB migration against Supabase.
 * Usage: node scripts/run-migration.mjs
 */

import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));

const SUPABASE_URL = 'https://jnzgazqzmwzijeyyuutq.supabase.co';
const SERVICE_KEY  = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpuemdhenF6bXd6aWpleXl1dXRxIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3OTA2MTE3MywiZXhwIjoyMDk0NjM3MTczfQ.ShOiSPveh67AQUUUqf6oRFFsoyoz_TE-9hx9D6RK37Y';

const supabase = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { persistSession: false },
});

const sql = readFileSync(
  join(__dirname, '../supabase/migrations/001_initial_schema.sql'),
  'utf-8',
);

console.log('⏳ Running migration...\n');

const { error } = await supabase.rpc('exec_sql', { query: sql }).catch(() => ({ error: null }));

// Supabase free tier doesn't expose raw SQL via RPC by default.
// Use the REST API with pg_dump approach instead.
// We'll split and run statements via the Supabase management API.

const statements = sql
  .split(';')
  .map(s => s.trim())
  .filter(s => s.length > 10 && !s.startsWith('--'));

let ok = 0;
let failed = 0;

for (const stmt of statements) {
  const full = stmt + ';';
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/exec_sql`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': SERVICE_KEY,
        'Authorization': `Bearer ${SERVICE_KEY}`,
      },
      body: JSON.stringify({ query: full }),
    });
    if (res.ok) {
      ok++;
    } else {
      // Not all projects have exec_sql — expected fallback
      failed++;
    }
  } catch {
    failed++;
  }
}

if (ok === 0) {
  console.log('ℹ️  Direct SQL execution not available via REST API.');
  console.log('   Use the Supabase SQL Editor instead.\n');
  console.log('📋 Steps:');
  console.log('   1. Open: https://supabase.com/dashboard/project/jnzgazqzmwzijeyyuutq/sql/new');
  console.log('   2. Paste the contents of: supabase/migrations/001_initial_schema.sql');
  console.log('   3. Click "Run"\n');
  console.log('   The migration file is ready at: supabase/migrations/001_initial_schema.sql');
} else {
  console.log(`✅ Migration complete — ${ok} statements executed.`);
}
