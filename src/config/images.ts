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
  '**.rockstargames.com',       // includes www, which serves the official GTA VI art
  'media-rockstargames-com.akamaized.net',
  '**.akamaized.net',
  '**.playstation.com',
  '**.xbox.com',
  '**.steamstatic.com',
  '**.akamai.steamstatic.com',
  'i.ytimg.com',                // YouTube thumbnails
  '**.ytimg.com',
  'upload.wikimedia.org',

  // Deliberately absent: images.unsplash.com. Stock photography is how V1
  // illustrated 36 articles — one photograph of a street that exists in no
  // Grand Theft Auto game, reused across five different games. Removing the
  // host from the allowlist is what stops it coming back by accident.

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

/**
 * Clean up a publisher image URL before it is stored.
 *
 * Two faults come in from feeds, and both are silent — the image still loads,
 * so nothing looks broken while the article quietly underperforms:
 *
 *   1. **HTML entities survive the parse.** Feed XML carries `&amp;` inside
 *      an href, and an og:image lifted from a page carries it too, so URLs
 *      arrive as `?width=690&amp;quality=85`. Some CDNs tolerate the literal
 *      `&amp;` as a parameter name and hand back a default rendition anyway.
 *
 *   2. **The declared width is a thumbnail width.** GameSpot's og:image is
 *      `?w=300`; Eurogamer's is `?width=690`. Google Discover and the news
 *      carousel both want at least 1200px, so a 300px cover is not a small
 *      image — it is an article that cannot appear on the surfaces that carry
 *      most of a games site's traffic.
 *
 * Both CDNs honour a larger value on the same parameter, verified against
 * live responses, so raising it is a rewrite rather than a gamble. Widths
 * already at or above 1200 are left exactly as they are.
 */
const WIDTH_PARAMS = ['width', 'w', 'size', 'maxwidth'];
const MIN_COVER_WIDTH = 1200;

export function normalizeImageUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const decoded = raw.replace(/&amp;/g, '&').trim();

  let url: URL;
  try {
    url = new URL(decoded);
  } catch {
    return null;
  }

  for (const key of WIDTH_PARAMS) {
    const value = url.searchParams.get(key);
    if (value === null) continue;
    const n = Number(value);
    if (Number.isFinite(n) && n > 0 && n < MIN_COVER_WIDTH) {
      url.searchParams.set(key, String(MIN_COVER_WIDTH));
      // A height fixed alongside a raised width would letterbox the result.
      if (url.searchParams.has('height')) url.searchParams.delete('height');
      if (url.searchParams.has('h')) url.searchParams.delete('h');
    }
  }

  return url.toString();
}
