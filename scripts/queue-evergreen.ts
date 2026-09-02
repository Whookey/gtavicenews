/**
 * Queue the whole seeded evergreen backlog at once.
 *
 * The daily maintenance pass queues two topics a day, which is the right
 * steady-state rate for gap-analysis topics that trickle in. It is the wrong
 * rate for the twenty seeded launch topics, none of which had been written:
 * they target the highest-volume queries this site will ever have a claim to
 * — "when is gta 6 coming out", "gta 6 map size", "gta 6 preorder" — and at
 * two a day the last of them lands ten days from now, against a release date
 * that is eleven weeks out. A page that ranks needs to exist long before the
 * traffic arrives, not shortly after.
 *
 * One-off by design. The daily rate stays as it is.
 *
 *   npx tsx scripts/queue-evergreen.ts
 */

import './_env';
import { createAdminClient } from '../src/lib/supabase/admin';
import { enqueue } from '../src/lib/newsroom/jobs';

async function main() {
  const sb = createAdminClient();
  const { data, error } = await sb
    .from('editorial_topics')
    .select('id, title, score')
    .eq('status', 'open')
    .order('score', { ascending: false });
  if (error) throw error;

  let queued = 0;
  for (const topic of data ?? []) {
    const id = await enqueue('evergreen_topic', { topicId: topic.id }, {
      // Same daily key as the scheduled pass, so a manual run and the
      // nightly one cannot queue the same topic twice.
      idempotencyKey: `evergreen:${topic.id}:${new Date().toISOString().slice(0, 10)}`,
      priority: 20,
      maxAttempts: 3,
    });
    if (id) {
      queued++;
      console.log(`  queued ${topic.score}  ${topic.title}`);
    }
  }
  console.log(`\n${queued} queued of ${data?.length ?? 0} open topics`);
}

main().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });
