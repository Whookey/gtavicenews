/**
 * Site-wide constants. One place, so nothing drifts between the sitemap, the
 * schema.org blocks, the RSS feed and the social pipeline.
 */

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://gtavicenews.com').replace(/\/$/, '');
export const SITE_NAME = 'GTAViceNews';
export const SITE_TAGLINE = 'Grand Theft Auto news, guides and analysis';

/**
 * The masthead.
 *
 * This site's articles are written by an AI newsroom under human editorial
 * ownership. Inventing a staff of fake reporters with fake headshots would be
 * both a lie to readers and, since 2024's guidance, an active ranking risk.
 * So the byline is the publication itself, every article carries what it was
 * built from, and the editorial policy page says plainly how it is made.
 */
export const PUBLISHER = {
  name: SITE_NAME,
  legalName: 'GTAViceNews',
  byline: 'GTAViceNews Newsroom',
  email: 'editorial@gtavicenews.com',
  logo: `${SITE_URL}/logo.svg`,
  sameAs: ['https://twitter.com/gtavicenews'],
} as const;

export const X_HANDLE = '@gtavicenews';

/** Article length targets by content type — never one blanket minimum. */
export const LENGTH_TARGETS: Record<string, { min: number; target: number; max: number }> = {
  breaking:   { min: 180, target: 320,  max: 700 },
  news:       { min: 350, target: 650,  max: 1200 },
  update:     { min: 250, target: 500,  max: 900 },
  explainer:  { min: 700, target: 1100, max: 2000 },
  analysis:   { min: 800, target: 1300, max: 2400 },
  guide:      { min: 700, target: 1400, max: 3000 },
  how_to:     { min: 500, target: 900,  max: 1800 },
  faq:        { min: 250, target: 500,  max: 900 },
  easter_egg: { min: 400, target: 800,  max: 1500 },
  comparison: { min: 600, target: 1100, max: 2000 },
  list:       { min: 600, target: 1200, max: 2500 },
  entity:     { min: 400, target: 900,  max: 2000 },
};

export function lengthTarget(contentType: string) {
  return LENGTH_TARGETS[contentType] ?? LENGTH_TARGETS.news;
}
