import createMiddleware from 'next-intl/middleware';
import { NextRequest, NextResponse } from 'next/server';
import { routing } from '@/i18n/routing';
import { LOCALE_CODES, DEFAULT_LOCALE } from '@/config/locales';

const intlMiddleware = createMiddleware(routing);

/**
 * Legacy path map.
 *
 * V1 localised every route segment. V2 does not (see i18n/routing.ts), so
 * every indexed URL under the old scheme needs a permanent redirect to its new
 * equivalent — including the sections V2 removed entirely, which are handled
 * at the edge in netlify.toml.
 *
 * Ordered longest-first at match time so `/haberler/slug` maps before
 * `/haberler`.
 */
const LEGACY_SEGMENTS: Record<string, string> = {
  haberler: 'news',
  noticias: 'news',
  nachrichten: 'news',
  rehber: 'guides',
  guia: 'guides',
  leitfaden: 'guides',
  teoriler: 'gta-6',
  teorias: 'gta-6',
  theorien: 'gta-6',
};

/** Old top-level pages that now live under the GTA VI hub. */
const LEGACY_PAGES: Record<string, string> = {
  'release-date': 'games/gta-6',
  characters: 'games/gta-6',
  map: 'games/gta-6',
  trailer: 'games/gta-6',
  theories: 'games/gta-6',
};

function detectLocale(req: NextRequest): string {
  const header = req.headers.get('accept-language') ?? '';
  const ranked = header
    .split(',')
    .map(part => {
      const [tag, q] = part.trim().split(';q=');
      return { lang: tag.split('-')[0].toLowerCase(), q: q ? Number.parseFloat(q) : 1 };
    })
    .sort((a, b) => b.q - a.q);

  for (const { lang } of ranked) {
    if (LOCALE_CODES.includes(lang)) return lang;
  }
  return DEFAULT_LOCALE;
}

export default async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Admin is authenticated inside the route group's own layout, which can read
  // the session properly. Doing it here as well meant two sources of truth for
  // one rule, and a middleware Supabase call on every admin navigation.
  if (pathname.startsWith('/admin')) return NextResponse.next();
  if (pathname.startsWith('/api')) return NextResponse.next();

  if (pathname === '/') {
    return NextResponse.redirect(new URL(`/${detectLocale(req)}`, req.url), 307);
  }

  const segments = pathname.split('/').filter(Boolean);
  const [maybeLocale, ...rest] = segments;

  if (LOCALE_CODES.includes(maybeLocale) && rest.length > 0) {
    // /tr/haberler/some-slug -> /tr/news/some-slug
    const mapped = LEGACY_SEGMENTS[rest[0]];
    if (mapped) {
      const target = `/${maybeLocale}/${[mapped, ...rest.slice(1)].join('/')}`;
      return NextResponse.redirect(new URL(target, req.url), 301);
    }

    // /en/release-date -> /en/games/gta-6
    if (rest.length === 1 && LEGACY_PAGES[rest[0]]) {
      return NextResponse.redirect(new URL(`/${maybeLocale}/${LEGACY_PAGES[rest[0]]}`, req.url), 301);
    }
  }

  return intlMiddleware(req);
}

export const config = {
  // Everything except Next internals, API routes and files with an extension.
  // og-image is named explicitly because it has no file extension and is not
  // under /api, so the locale middleware claimed it and answered a social
  // crawler's request for the card with a 307 to /en/og-image. Crawlers do
  // not follow that: the preview simply comes back empty.
  matcher: ['/((?!_next|_vercel|api|og-image|.*\\..*).*)'],
};
