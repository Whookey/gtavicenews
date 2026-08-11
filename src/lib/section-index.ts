import { createClient } from '@supabase/supabase-js';
import type { Locale } from '../types';

/**
 * Decides whether a section listing page should be indexable.
 *
 * A section with nothing in it is a liability, not a neutral placeholder: an
 * empty /guides or /forum is a page a crawler can only read as thin content,
 * and a site whose nav leads to several of them reads as low value overall.
 * Rather than hide the sections from users — they are real features waiting
 * on content — we simply stop advertising them to search engines until they
 * have something to show.
 *
 * Fails open (returns true) whenever the count can't be established. A
 * transient Supabase error should not silently deindex a healthy section.
 */

type Section = 'guides' | 'forum' | 'theories';

const TABLE: Record<Section, { table: string; publishedOnly: boolean }> = {
  guides: { table: 'guides', publishedOnly: true },
  forum: { table: 'forum_threads', publishedOnly: false },
  theories: { table: 'theories', publishedOnly: true },
};

function anonClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

/** Rows a section holds for one locale. Returns null if it can't be read. */
export async function sectionCount(section: Section, locale: Locale): Promise<number | null> {
  const sb = anonClient();
  if (!sb) return null;

  const { table, publishedOnly } = TABLE[section];
  let query = sb.from(table).select('id', { count: 'exact', head: true }).eq('locale', locale);
  if (publishedOnly) query = query.eq('status', 'published');

  const { count, error } = await query;
  if (error) {
    console.error(`[section-index] count failed for ${section}/${locale}:`, error.message);
    return null;
  }
  return count ?? 0;
}

/** Metadata.robots value for a section listing page in one locale. */
export async function sectionRobots(section: Section, locale: Locale) {
  const count = await sectionCount(section, locale);
  // null = unknown, treat as populated so an outage can't deindex the site.
  const empty = count === 0;
  return { index: !empty, follow: true };
}
