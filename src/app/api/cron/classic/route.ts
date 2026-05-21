import { NextRequest, NextResponse } from 'next/server';
import { runGamePipeline } from '@/lib/pipeline/run-game';
import { getClassicGameForToday } from '@/lib/pipeline/game-config';

function isAuthorized(req: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  const auth   = req.headers.get('authorization') ?? '';
  if (req.headers.get('x-netlify-scheduled') === 'true') return true;
  if (secret && auth === `Bearer ${secret}`) return true;
  return false;
}

// POST /api/cron/classic — Classic GTA rotation (day-of-week picks the game)
// Mon=GTA5 Tue=SA Wed=GTA4 Thu=VC Fri=GTA3 Sat=GTA5 Sun=Series
export async function POST(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const gameKey = getClassicGameForToday();

  try {
    const result = await runGamePipeline(gameKey);
    return NextResponse.json({ success: true, todayGame: gameKey, ...result });
  } catch (err: unknown) {
    const error = err as Error;
    return NextResponse.json({ error: error.message, gameKey }, { status: 500 });
  }
}

export async function GET() {
  const todayGame = getClassicGameForToday();
  return NextResponse.json({
    endpoint: 'Classic GTA Rotation Cron',
    schedule: '0 18 * * *',
    todayGame,
    rotation: {
      0: 'gta_series',
      1: 'gta5',
      2: 'gta_sa',
      3: 'gta4',
      4: 'gta_vc',
      5: 'gta3',
      6: 'gta5',
    },
  });
}
