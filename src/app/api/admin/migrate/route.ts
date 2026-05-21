import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

/**
 * POST /api/admin/migrate
 * One-time migration: adds game_key column to articles and guides.
 * Protected by CRON_SECRET.
 *
 * Run once after deploy:
 *   curl -X POST https://gtavicenews.com/api/admin/migrate \
 *     -H "Authorization: Bearer $CRON_SECRET"
 */
export async function POST(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const auth   = req.headers.get('authorization') ?? '';
  if (!secret || auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const sb = createAdminClient();

  // Check if game_key already exists
  const { error: checkError } = await sb
    .from('articles')
    .select('game_key')
    .limit(1);

  if (!checkError) {
    return NextResponse.json({
      status: 'already_done',
      message: 'game_key column already exists in articles table',
    });
  }

  // Column doesn't exist — provide the SQL to run manually
  const migrationSql = `
-- Run this in Supabase SQL Editor:
ALTER TABLE articles ADD COLUMN IF NOT EXISTS game_key TEXT DEFAULT 'gta6';
ALTER TABLE guides   ADD COLUMN IF NOT EXISTS game_key TEXT DEFAULT 'gta6';
UPDATE articles SET game_key = 'gta6' WHERE game_key IS NULL;
UPDATE guides   SET game_key = 'gta6' WHERE game_key IS NULL;
CREATE INDEX IF NOT EXISTS idx_articles_game_key ON articles(game_key);
CREATE INDEX IF NOT EXISTS idx_guides_game_key   ON guides(game_key);
  `.trim();

  return NextResponse.json({
    status: 'migration_needed',
    message: 'Please run the following SQL in your Supabase SQL Editor',
    supabase_dashboard: 'https://supabase.com/dashboard/project/jnzgazqzmwzijeyyuutq/sql/new',
    sql: migrationSql,
  });
}

export async function GET() {
  const sb = createAdminClient();
  const { error } = await sb.from('articles').select('game_key').limit(1);
  return NextResponse.json({
    game_key_exists: !error,
    status: error ? 'migration_needed' : 'ready',
  });
}
