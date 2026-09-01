/**
 * Which hosts may serve a cover image.
 *
 * One list, used in two places that must never disagree:
 *
 *   1. `next.config.ts` — Next refuses to optimise an image from a host it
 *      does not know, returning 400 from /_next/image.
 *   2. `newsroom/write.ts` — a cover from an unlisted host is not stored.
 *
 * Keeping them in sync matters more than it looks. Publishers serve images
 * from CDNs whose names share nothing with the site: Eurogamer uses
 * assetsio.gnwcdn.com, IGN uses ignimgs.com. Allowlisting `**.eurogamer.net`
 * and `**.ign.com` — which is exactly what V1 did — matches neither, so every
 * article from those two outlets shipped with a broken hero image. A broken
 * hero is not a cosmetic problem: Discover and the News carousel both require
 * a usable image, and a story without one is ineligible for the surfaces that
 * carry the traffic.
 *
 * Validating at write time is what makes this safe rather than merely tidy. A
 * host we cannot render never reaches the database, so the page degrades to a
 * clean text card instead of a broken image box — and adding a publisher is a
 * one-line change here rather than a mystery to debug later.
 *
 * Wildcards are deliberately narrow. A `**` catch-all would turn our image
 * optimiser into an open proxy for arbitrary remote content.
 */

export const IMAGE_HOST_PATTERNS: readonly string[] = [
  // Our own storage — generated and uploaded assets.
  '**.supabase.co',

  // Publisher CDNs, paired with the outlet they actually belong to.
  'assetsio.gnwcdn.com',        // Eurogamer / Gamer Network
  '**.gnwcdn.com',
  '**.ignimgs.com',             // IGN
  '**.ign.com',
  '**.gamespot.com',
  '**.gamesradar.com',
  '**.futurecdn.net',           // Future plc (GamesRadar, PC Gamer)
  '**.kotaku.com',
  '**.kinja-img.com',           // Kotaku / G/O Media
  '**.pcgamesn.com',
  '**.videogameschronicle.com',
  '**.rockpapershotgun.com',
  '**.insider-gaming.com',
  '**.rockstargames.com',
  'media-rockstargames-com.akamaized.net',
  '**.akamaized.net',
  '**.playstation.com',
  '**.xbox.com',
  '**.steamstatic.com',
  '**.akamai.steamstatic.com',
  'i.ytimg.com',                // YouTube thumbnails
  '**.ytimg.com',
  'upload.wikimedia.org',
  'images.unsplash.com',

  // Legacy hosts still referenced by V1 articles.
  '**.srcdn.com',
  '**.nme.com',
  '**.rockstarintel.com',
  '**.gamerant.com',
  '**.eurogamer.net',
  '**.gamestar.de',
  'static.gosugamers.net',
  'forum-cfx-re.akamaized.net',
];

/** Turn a pattern into a matcher. Only a leading `**.` wildcard is supported. */
function matches(hostname: string, pattern: string): boolean {
  if (pattern.startsWith('**.')) {
    const suffix = pattern.slice(2); // keeps the leading dot
    return hostname.endsWith(suffix) || hostname === suffix.slice(1);
  }
  return hostname === pattern;
}

/**
 * Whether a cover URL can actually be rendered.
 *
 * Called before a cover is stored, so an unrenderable image becomes "no
 * image" rather than a broken one.
 */
export function isRenderableImage(url: string | null | undefined): boolean {
  if (!url) return false;
  try {
    const { protocol, hostname } = new URL(url);
    if (protocol !== 'https:') return false;
    return IMAGE_HOST_PATTERNS.some(p => matches(hostname, p));
  } catch {
    return false;
  }
}

/** The shape `next.config.ts` needs. */
export const REMOTE_PATTERNS = IMAGE_HOST_PATTERNS.map(hostname => ({
  protocol: 'https' as const,
  hostname,
}));
