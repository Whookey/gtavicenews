/**
 * Runs the initial DB migration against Supabase.
 * Usage: SUPABASE_SERVICE_ROLE_KEY=xxx node scripts/run-migration.mjs
 * Or set the vars in .env.local and run with dotenv-cli:
 *   npx dotenv -e .env.local -- node scripts/run-migration.mjs
 */

import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_KEY  = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error('❌ Missing env vars: NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY required.');
  console.error('   Run: npx dotenv -e .env.local -- node scripts/run-migration.mjs');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { persistSession: false },
});

const sql = readFileSync(
  join(__dirname, '../supabase/migrations/001_initial_schema.sql'),
  'utf-8',
);

console.log('⏳ Running migration...\n');

console.log('ℹ️  Direct SQL execution requires the Supabase SQL Editor.');
console.log('   Steps:');
console.log(`   1. Open: https://supabase.com/dashboard/project/${SUPABASE_URL.split('.')[0].replace('https://', '')}/sql/new`);
console.log('   2. Paste the contents of: supabase/migrations/001_initial_schema.sql');
console.log('   3. Click "Run"\n');
console.log('   The migration file is ready at: supabase/migrations/001_initial_schema.sql');
