/**
 * Idempotent: creates the 'posts' Supabase Storage bucket if missing.
 * Fixes a pre-existing bug — src/components/ui/ImageUploader.tsx uploads
 * thread/theory cover images to a 'posts' bucket that has never existed in
 * production, so every community image upload silently fell back to a
 * local-only blob URL that didn't survive publish.
 *
 * Usage: npx tsx scripts/ensure-storage-buckets.ts
 */

import { readFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const here = dirname(fileURLToPath(import.meta.url));
const envPath = resolve(here, '..', '.env.local');
for (const line of readFileSync(envPath, 'utf8').split(/\r?\n/)) {
  const m = line.match(/^([A-Z_][A-Z0-9_]*)=(.*)$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim();
}

async function main() {
  const { createAdminClient } = await import('../src/lib/supabase/admin');
  const sb = createAdminClient();

  const { data: buckets, error: listErr } = await sb.storage.listBuckets();
  if (listErr) throw new Error(`listBuckets: ${listErr.message}`);

  const exists = buckets?.some(b => b.name === 'posts');
  if (exists) {
    console.log("'posts' bucket already exists — nothing to do.");
    return;
  }

  const { error: createErr } = await sb.storage.createBucket('posts', {
    public: true,
    fileSizeLimit: '8MB',
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
  });
  if (createErr) throw new Error(`createBucket: ${createErr.message}`);

  console.log("Created 'posts' bucket (public, 8MB limit, image/* only).");
}

main().catch(err => {
  console.error('[ensure-storage-buckets] FAILED:', err?.message ?? err);
  process.exit(1);
});
