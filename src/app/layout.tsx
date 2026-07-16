import type { Metadata } from 'next';
import { Bebas_Neue, Space_Grotesk, IBM_Plex_Mono } from 'next/font/google';
import { headers } from 'next/headers';
import { Suspense } from 'react';
import '@/styles/globals.css';
import PageProgress from '@/components/common/PageProgress';

const bebasNeue = Bebas_Neue({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-display',
  display: 'swap',
  preload: true,
});

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
  preload: true,
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-mono',
  display: 'swap',
  preload: false, // mono is not LCP-critical
});

export const metadata: Metadata = {
  metadataBase: new URL('https://gtavicenews.com'),
  title: {
    default: 'GTAViceNews — GTA VI Community Hub',
    template: '%s | GTAViceNews',
  },
  description: 'The #1 GTA VI community. Forum, theories, news, leaks, and more.',
  robots: { index: true, follow: true },
  openGraph: {
    type: 'website',
    siteName: 'GTAViceNews',
    images: ['/og/default.svg'],
  },
  twitter: { card: 'summary_large_image' },
  icons: {
    icon: [
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/favicon-32.png', sizes: '32x32', type: 'image/png' },
    ],
    apple: '/apple-touch-icon.png',
  },
  manifest: '/site.webmanifest',
  // Hint browser to preconnect to Supabase for faster API calls
  other: {
    'link-rel-preconnect-supabase': 'https://jnzgazqzmwzijeyyuutq.supabase.co',
  },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const h = await headers();
  const locale = h.get('x-next-intl-locale') ?? 'en';

  return (
    <html
      lang={locale}
      dir="ltr"
      suppressHydrationWarning
      className={`${bebasNeue.variable} ${spaceGrotesk.variable} ${ibmPlexMono.variable}`}
    >
      <head>
        {/* Preconnect to speed up font & asset delivery */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://jnzgazqzmwzijeyyuutq.supabase.co" />
        {/* Prevent FOUC on dark theme */}
        <meta name="theme-color" content="#08131a" />
        <meta name="color-scheme" content="dark" />
        {/* Viewport: prevent auto-zoom on iOS inputs */}
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=5, viewport-fit=cover" />
        {/* Google AdSense site verification */}
        <meta name="google-adsense-account" content="ca-pub-6022163568235763" />
        <script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-6022163568235763"
          crossOrigin="anonymous"
        />
        {/* Google Analytics (gtag.js) */}
        <script async src="https://www.googletagmanager.com/gtag/js?id=G-SH6W27MTYV" />
        <script dangerouslySetInnerHTML={{ __html: `
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', 'G-SH6W27MTYV');
        `}} />
      </head>
      <body className="font-sans min-h-screen flex flex-col antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:p-4 focus:bg-bg focus:text-neon-yellow"
        >
          Skip to content
        </a>
        <Suspense fallback={null}>
          <PageProgress />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
