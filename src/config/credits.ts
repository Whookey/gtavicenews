/**
 * Who to credit for an image, derived from the host that serves it.
 *
 * Publisher CDNs rarely carry the publisher's name — Eurogamer's images come
 * from assetsio.gnwcdn.com, IGN's from ignimgs.com — so a credit line built
 * by showing the hostname would read as gibberish to a reader and as nothing
 * at all to a rights holder. This maps the CDN back to the masthead that owns
 * it.
 *
 * An unmapped host returns null rather than a guess. A wrong credit is worse
 * than no credit: it attributes someone's work to a party that did not make
 * it.
 */

const CREDIT_BY_HOST: ReadonlyArray<readonly [RegExp, string]> = [
  [/(^|\.)gnwcdn\.com$/, 'Eurogamer'],
  [/(^|\.)eurogamer\.net$/, 'Eurogamer'],
  [/(^|\.)ignimgs\.com$/, 'IGN'],
  [/(^|\.)ign\.com$/, 'IGN'],
  [/(^|\.)gamespot\.com$/, 'GameSpot'],
  [/(^|\.)gamesradar\.com$/, 'GamesRadar+'],
  [/(^|\.)futurecdn\.net$/, 'Future plc'],
  [/(^|\.)kotaku\.com$/, 'Kotaku'],
  [/(^|\.)kinja-img\.com$/, 'Kotaku'],
  [/(^|\.)pcgamesn\.com$/, 'PCGamesN'],
  [/(^|\.)videogameschronicle\.com$/, 'Video Games Chronicle'],
  [/(^|\.)rockpapershotgun\.com$/, 'Rock Paper Shotgun'],
  [/(^|\.)insider-gaming\.com$/, 'Insider Gaming'],
  [/(^|\.)srcdn\.com$/, 'Screen Rant'],
  [/(^|\.)nme\.com$/, 'NME'],
  [/(^|\.)rockstarintel\.com$/, 'RockstarINTEL'],
  [/(^|\.)gamerant\.com$/, 'Game Rant'],
  [/(^|\.)gamestar\.de$/, 'GameStar'],
  [/(^|\.)gosugamers\.net$/, 'GosuGamers'],

  // First-party sources. `GAME_ART` carries its own explicit credit and takes
  // precedence; these entries only catch legacy rows. Attributing every Steam
  // and YouTube image to Rockstar is a safe generalisation on a site that
  // covers one publisher's games and nothing else — it would not be on a
  // general games site, so it is written down rather than assumed.
  [/(^|\.)rockstargames\.com$/, 'Rockstar Games'],
  [/(^|\.)steamstatic\.com$/, 'Rockstar Games'],
  [/(^|\.)ytimg\.com$/, 'Rockstar Games'],
  [/(^|\.)playstation\.com$/, 'Sony Interactive Entertainment'],
  [/(^|\.)xbox\.com$/, 'Microsoft'],
  [/(^|\.)cfx\.re$/, 'Cfx.re'],
  [/forum-cfx-re\.akamaized\.net$/, 'Cfx.re'],
  [/(^|\.)wikimedia\.org$/, 'Wikimedia Commons'],
];

export function creditForUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  let host: string;
  try {
    host = new URL(url).hostname;
  } catch {
    return null;
  }
  for (const [pattern, name] of CREDIT_BY_HOST) {
    if (pattern.test(host)) return name;
  }
  return null;
}
