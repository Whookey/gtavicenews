import { ImageResponse } from 'next/og';
import { SITE_NAME, SITE_TAGLINE } from '@/config/site';

/**
 * The share card for pages that are not a single article.
 *
 * Articles carry a real photograph or official screenshot, so they never
 * reach this. What does reach it is the homepage, the section indexes and the
 * policy pages — and what those were sharing before was `/og/default.svg`.
 * No social platform renders SVG in a link preview: X, Facebook, WhatsApp and
 * Slack all silently drop it, so every share of the homepage appeared as a
 * bare grey link. A PNG is the only format that works, and this is the
 * cheapest way to produce one that stays in sync with the site's own type and
 * colour.
 *
 * Rendered rather than committed as a file so it cannot drift from the design
 * tokens, and cached hard because it never changes between deploys.
 *
 * Deliberately typographic: it is our card, so it carries our name, not
 * Rockstar's artwork. Borrowing the key art here would imply the site's own
 * pages are Rockstar's pages.
 */
export const runtime = 'nodejs';

// Local consts, not exports. A route handler may only export HTTP verbs and a
// fixed set of segment options, and Next fails the build on anything else.
const SIZE = { width: 1200, height: 630 };

export async function GET() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: '#0d0d0f',
          padding: 72,
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <div style={{ width: 20, height: 56, background: '#ff4d7d' }} />
          <div style={{ color: '#f2f2f4', fontSize: 44, fontWeight: 700, letterSpacing: -1 }}>
            {SITE_NAME}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div style={{ color: '#f2f2f4', fontSize: 82, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2 }}>
            {SITE_TAGLINE}
          </div>
          <div style={{ color: '#a8a8b1', fontSize: 32 }}>
            GTA VI · GTA Online · the whole series
          </div>
        </div>
      </div>
    ),
    {
      ...SIZE,
      headers: {
        'cache-control': 'public, max-age=31536000, immutable',
      },
    },
  );
}
