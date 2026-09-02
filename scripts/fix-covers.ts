/**
 * Repair every cover image that does not show what its article is about.
 *
 * Two classes of wrong image reached production under V1:
 *
 *   * 36 articles carried Unsplash stock photography. One photograph of a
 *     street corner was the cover of fourteen different articles spanning
 *     five different games.
 *   * 100 carried AI-generated neon cityscapes stored under `ai-covers/`.
 *     These are the more serious problem. They are competent illustrations of
 *     nothing, and one of them sits under the headline "Official GTA VI
 *     Visual Confirms Dynamic Port of Miami Location" — where a reader has
 *     every reason to believe the picture IS the official visual the headline
 *     is about. That is a fabricated claim; it just happens to be made in
 *     pixels rather than in a sentence.
 *
 * Both are replaced with official first-party art of the game the article
 * covers, credited to Rockstar and described honestly in the alt text. Where
 * an article already carries the publisher's own image for its story, that is
 * left alone — it is the best possible illustration — and only the missing
 * credit is filled in.
 *
 * Idempotent: re-running changes nothing once every cover is sound.
 *
 *   npx tsx scripts/fix-covers.ts          # report only
 *   npx tsx scripts/fix-covers.ts --apply  # write
 */

import './_env';
import { createClient } from '@supabase/supabase-js';
import { isRenderableImage, normalizeImageUrl } from '../src/config/images';
import { officialArtFor } from '../src/config/game-art';
import { creditForUrl } from '../src/config/credits';

const APPLY = process.argv.includes('--apply');

const sb = createClient(
  requireEnv('NEXT_PUBLIC_SUPABASE_URL'),
  requireEnv('SUPABASE_SERVICE_ROLE_KEY'),
  { auth: { persistSession: false } },
);

function requireEnv(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`${name} is not set`);
  return v;
}

/**
 * Whether an existing cover may stay.
 *
 * Renderability is necessary but not sufficient: the AI covers live on our
 * own Supabase storage, which is allowlisted and renders perfectly. What
 * disqualifies them is what they depict, not where they are served from.
 */
function isTruthfulCover(url: string | null): boolean {
  if (!isRenderableImage(url)) return false;
  if (url!.includes('/ai-covers/')) return false;      // generated, depicts nothing real
  if (url!.includes('unsplash.com')) return false;     // stock photo, unrelated to the story
  return true;
}

interface Row {
  id: string;
  translation_group: string | null;
  slug: string;
  locale: string;
  title: string;
  game_key: string | null;
  category: string | null;
  cover_url: string | null;
  cover_alt: string | null;
  cover_credit: string | null;
}

async function main() {
  const rows: Row[] = [];
  const PAGE = 500;
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await sb
      .from('articles')
      .select('id, translation_group, slug, locale, title, game_key, category, cover_url, cover_alt, cover_credit')
      .is('deleted_at', null)
      .range(from, from + PAGE - 1);
    if (error) throw error;
    if (!data?.length) break;
    rows.push(...(data as Row[]));
    if (data.length < PAGE) break;
  }

  let replaced = 0;
  let credited = 0;
  let unchanged = 0;
  const updates: Array<{ id: string; cover_url: string; cover_alt: string; cover_credit: string }> = [];

  for (const r of rows) {
    // A reference page inherited a news photograph along with the headline of
    // the event it was taken for, so "Rockstar confirms GTA 6 won't have
    // microtransactions" ended up captioning "GTA 6 vs GTA 5: What Has
    // Actually Changed". Reference pages take official art instead.
    const isReference = r.category === 'guides';

    if (!isReference && isTruthfulCover(r.cover_url)) {
      // Keep the publisher's own image — it illustrates this exact story and
      // nothing we could substitute would be better — but repair the URL and
      // fill in the credit that V1 never recorded.
      const url = normalizeImageUrl(r.cover_url) ?? r.cover_url!;
      const credit = r.cover_credit ?? creditForUrl(url);
      const alt = r.cover_alt && r.cover_alt.length >= 15 ? r.cover_alt : r.title.slice(0, 200);
      if (credit && (url !== r.cover_url || !r.cover_credit || alt !== r.cover_alt)) {
        updates.push({ id: r.id, cover_url: url, cover_alt: alt, cover_credit: credit });
        credited++;
      } else {
        unchanged++;
      }
      continue;
    }

    // Seed on translation_group so all four language editions of one story
    // share a cover. A reader switching languages should see the same
    // article, not what looks like a different one.
    const seed = r.translation_group ?? r.id;
    const art = officialArtFor(r.game_key, seed);
    if (!art) {
      unchanged++;
      continue;
    }
    // Reference pages always resolve to official art, so without this check
    // every run rewrote all 80 of them with the values they already had.
    // Harmless to the data, not harmless to updated_at: that column feeds
    // <lastmod> in the sitemap, and telling crawlers 80 pages changed when
    // nothing did is a freshness signal we have not earned.
    if (r.cover_url === art.url && r.cover_alt === art.description && r.cover_credit === art.credit) {
      unchanged++;
      continue;
    }

    updates.push({ id: r.id, cover_url: art.url, cover_alt: art.description, cover_credit: art.credit });
    replaced++;
  }

  console.log(`rows=${rows.length} replace=${replaced} credit-only=${credited} unchanged=${unchanged}`);

  if (!APPLY) {
    for (const u of updates.slice(0, 5)) console.log('  would set', u.cover_url.slice(0, 90), '|', u.cover_alt);
    console.log('\ndry run — pass --apply to write');
    return;
  }

  let done = 0;
  for (const u of updates) {
    const { error } = await sb
      .from('articles')
      .update({ cover_url: u.cover_url, cover_alt: u.cover_alt, cover_credit: u.cover_credit })
      .eq('id', u.id);
    if (error) throw error;
    if (++done % 25 === 0) console.log(`  ${done}/${updates.length}`);
  }
  console.log(`updated ${done} articles`);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
