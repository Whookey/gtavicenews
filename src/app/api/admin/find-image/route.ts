import { NextResponse } from 'next/server';
import { findCoverImage } from '@/lib/image-finder';

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const { title, category, tags } = body as { title?: string; category?: string; tags?: string[] };

  if (!title) {
    return NextResponse.json({ error: 'title is required' }, { status: 400 });
  }

  const result = await findCoverImage(title, category ?? 'news', tags ?? []);
  if (!result) {
    return NextResponse.json({ error: 'No suitable image found' }, { status: 404 });
  }

  return NextResponse.json(result);
}
