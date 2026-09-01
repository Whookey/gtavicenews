import type { Metadata, Viewport } from 'next';
import { Archivo, Source_Serif_4 } from 'next/font/google';
import { headers } from 'next/headers';
import '@/styles/globals.css';
import { SITE_URL, SITE_NAME, SITE_TAGLINE } from '@/config/site';
import { DEFAULT_LOCALE, getLocale } from '@/config/locales';

/**
 * Two families, both variable, both subset to latin + latin-ext.
 *
 * V1 loaded three (Bebas Neue, Space Grotesk, IBM Plex Mono) for a site that
 * used the mono for decoration. Archivo carries every heading and all UI;
 * Source Serif carries article prose, where a serif measurably helps long-form
 * reading on a phone. latin-ext is not optional — Turkish (ş, ğ, İ) and
 * Spanish (ñ) headlines fall back to a system font without it, which is both
 * ugly and a layout shift.
 */
const archivo = Archivo({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-sans',
  display: 'swap',
  weight: ['400', '500', '600', '700', '800'],
  preload: true,
});

const sourceSerif = Source_Serif_4({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-serif',
  display: 'swap',
  weight: ['400', '600'],
  // Not on the critical path: headings render in Archivo, and the body text
  // this serves is below the fold on every article.
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${SITE_NAME} — ${SITE_TAGLINE}`, template: `%s | ${SITE_NAME}` },
  description: 'Grand Theft Auto news, guides and analysis. GTA VI, GTA Online and the whole series, updated continuously.',
  applicationName: SITE_NAME,
  icons: {
    icon: [
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/favicon-32.png', sizes: '32x32', type: 'image/png' },
    ],
    apple: '/apple-touch-icon.png',
  },
  manifest: '/site.webmanifest',
  formatDetection: { telephone: false },
  // Ownership verification for Search Console and Bing Webmaster Tools.
  // Read from the environment because the tokens belong to an account rather
  // than to the codebase, and because a wrong one silently un-verifies the
  // property. Absent variables emit nothing at all.
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || undefined,
    other: process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION
      ? { 'msvalidate.01': process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION }
      : undefined,
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  // Not maximumScale: 1 — capping zoom breaks the page for anyone who needs
  // to enlarge it, and it is a WCAG failure.
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#0d0d0f' },
  ],
};

/**
 * Applies the stored theme before first paint.
 *
 * Has to be inline and synchronous in <head>: anything deferred runs after the
 * first paint, so a dark-mode reader gets a white flash on every navigation.
 * Wrapped in try/catch because localStorage throws outright in some privacy
 * modes, and an exception here would leave the page unstyled.
 */
const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem('theme');if(!t){t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}document.documentElement.dataset.theme=t;}catch(e){}})();`;

/**
 * Google Consent Mode v2 defaults.
 *
 * Not optional and not a nicety: since March 2024 Google will not serve
 * personalised ads to traffic from the EEA, the UK or Switzerland unless the
 * page signals consent state through this API, and AdSense accounts serving
 * European traffic without it have their European inventory restricted. This
 * site publishes in German and Spanish, so European traffic is not an edge
 * case — it is a large part of the audience.
 *
 * Everything defaults to `denied`, which is the only correct starting point:
 * consent has not been given at the moment this script runs, so claiming it
 * has would be false regardless of where the reader is. The CMP configured in
 * the AdSense dashboard calls `consent update` once the reader answers, and
 * `wait_for_update` holds tags for 500ms so nothing fires against the default
 * in the gap.
 *
 * `ads_data_redaction` strips identifiers from ad requests made while consent
 * is denied. `url_passthrough` keeps campaign attribution working without
 * cookies, so declining does not silently break analytics for everyone.
 *
 * This must be inline and synchronous in <head> — the consent defaults have
 * to be on the dataLayer before gtag.js or the AdSense loader run, and both
 * of those load `afterInteractive` from ThirdParty. A deferred version of
 * this script would set the default after the requests it is meant to govern.
 */
const CONSENT_SCRIPT = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',functionality_storage:'granted',security_storage:'granted',wait_for_update:500});gtag('set','ads_data_redaction',true);gtag('set','url_passthrough',true);`;

/**
 * `lang` and `dir` come from the header next-intl's middleware sets.
 *
 * The root layout sits above the [locale] segment, so it cannot read the route
 * param — but it owns <html>, and an <html> with the wrong language is a real
 * accessibility failure: screen readers pick the wrong pronunciation for every
 * word on the page. Routes outside the locale tree (admin) fall back to the
 * default.
 */
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const requestHeaders = await headers();
  const locale = requestHeaders.get('x-next-intl-locale') ?? DEFAULT_LOCALE;
  const dir = getLocale(locale).dir;

  return (
    <html lang={locale} dir={dir} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: CONSENT_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <meta name="google-adsense-account" content="ca-pub-6022163568235763" />
      </head>
      <body className={`${archivo.variable} ${sourceSerif.variable} min-h-screen flex flex-col`}>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-2 focus:rounded focus:bg-accent focus:px-4 focus:py-2 focus:text-white"
        >
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
