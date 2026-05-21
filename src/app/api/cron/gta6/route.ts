import { NextRequest, NextResponse } from 'next/server';
import { runGamePipeline } from '@/lib/pipeline/run-game';

function isAuthorized(req: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  const auth   = req.headers.get('authorization') ?? '';
  if (req.headers.get('x-netlify-scheduled') === 'true') return true;
  if (secret && auth === `Bearer ${secret}`) return true;
  return false;
}

// POST /api/cron/gta6 — runs GTA VI pipeline (2 topics × 3 locales = 6 articles)
export async function POST(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const result = await runGamePipeline('gta6');
    return NextResponse.json({ success: true, ...result });
  } catch (err: unknown) {
    const error = err as Error;
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({ endpoint: 'GTA VI Pipeline Cron', schedule: '0 9 * * *' });
}
