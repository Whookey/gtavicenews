import createMiddleware from 'next-intl/middleware';
import { createServerClient } from '@supabase/ssr';
import { NextRequest, NextResponse } from 'next/server';
import { routing } from '@/i18n/routing';

const intlMiddleware = createMiddleware(routing);

// Detect preferred locale from Accept-Language header
function detectLocale(req: NextRequest): string {
  const acceptLang = req.headers.get('accept-language') ?? '';
  const supported = ['tr', 'es', 'de', 'en'];

  // Parse Accept-Language header values like "tr-TR,tr;q=0.9,en;q=0.8"
  const preferred = acceptLang
    .split(',')
    .map(part => {
      const [lang, q] = part.trim().split(';q=');
      return { lang: lang.split('-')[0].toLowerCase(), q: q ? parseFloat(q) : 1.0 };
    })
    .sort((a, b) => b.q - a.q);

  for (const { lang } of preferred) {
    if (supported.includes(lang)) return lang;
  }

  return 'en';
}

export default async function middleware(req: NextRequest) {
  const pathname = req.nextUrl.pathname;

  // ── Admin route protection ──────────────────────────────────────────────
  if (pathname.startsWith('/admin')) {
    if (pathname === '/admin/login') return NextResponse.next();

    const res = NextResponse.next();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll: () => req.cookies.getAll(),
          setAll: (cookiesToSet: Array<{ name: string; value: string; options?: Record<string, unknown> }>) => {
            cookiesToSet.forEach(({ name, value, options }) => {
              res.cookies.set(name, value, options as Parameters<typeof res.cookies.set>[2]);
            });
          },
        },
      }
    );

    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      const loginUrl = new URL('/admin/login', req.url);
      loginUrl.searchParams.set('redirectTo', pathname);
      return NextResponse.redirect(loginUrl);
    }
    return res;
  }

  // ── API routes: skip ───────────────────────────────────────────────────
  if (pathname.startsWith('/api')) return NextResponse.next();

  // ── Root "/" → detect language and redirect ────────────────────────────
  if (pathname === '/') {
    const locale = detectLocale(req);
    return NextResponse.redirect(new URL(`/${locale}`, req.url));
  }

  // ── All other routes: next-intl ────────────────────────────────────────
  return intlMiddleware(req);
}

export const config = {
  matcher: [
    '/admin/:path*',
    '/api/:path*',
    '/((?!_next|_vercel|.*\\..*).*)',
  ],
};
