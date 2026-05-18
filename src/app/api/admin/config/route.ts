import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

export async function GET() {
  const sb = createAdminClient();
  const { data } = await sb.from('pipeline_config').select('*').single();
  return NextResponse.json(data ?? {});
}

export async function PUT(req: NextRequest) {
  const sb = createAdminClient();
  const body = await req.json();

  const { data: existing } = await sb.from('pipeline_config').select('id').single();

  if (existing) {
    await sb.from('pipeline_config').update(body).eq('id', existing.id);
  } else {
    await sb.from('pipeline_config').insert(body);
  }

  return NextResponse.json({ ok: true });
}
