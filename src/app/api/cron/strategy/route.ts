import { NextRequest, NextResponse } from 'next/server';
import { runGamePipeline } from '@/lib/pipeline/run-game';
import { createAdminClient } from '@/lib/supabase/admin';

function isAuthorized(req: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  const auth   = req.headers.get('authorization') ?? '';
  if (req.headers.get('x-netlify-scheduled') === 'true') return true;
  if (secret && auth === `Bearer ${secret}`) return true;
  return false;
}

// POST /api/cron/strategy — Weekly strategy: GTA Series + fill gaps
// Runs every Monday at 08:00 UTC
export async function POST(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const sb = createAdminClient();
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

  // Find which games had fewest articles this week
  const { data: weeklyCounts } = await sb
    .from('articles')
    .select('game_key')
    .gte('created_at', sevenDaysAgo);

  const counts: Record<string, number> = {};
  (weeklyCounts ?? []).forEach((row: { game_key: string }) => {
    counts[row.game_key] = (counts[row.game_key] ?? 0) + 1;
  });

  const results = [];

  // Always run GTA Series editorial
  try {
    const seriesResult = await runGamePipeline('gta_series');
    results.push(seriesResult);
  } catch (err: unknown) {
    const error = err as Error;
    results.push({ gameKey: 'gta_series', error: error.message });
  }

  return NextResponse.json({
    success: true,
    strategy: 'weekly',
    weeklyCounts: counts,
    results,
  });
}

export async function GET() {
  return NextResponse.json({
    endpoint: 'Weekly Strategy Cron',
    schedule: '0 8 * * 1',
    description: 'Runs every Monday — GTA Series editorial + gap analysis',
  });
}
