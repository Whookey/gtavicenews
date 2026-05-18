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
});

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-mono',
  display: 'swap',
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
      <body className="font-sans min-h-screen flex flex-col antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:p-4 focus:bg-bg focus:text-neon-yellow"
        >
          Skip to content
        </a>
        {/* Page transition loading bar — Suspense needed for useSearchParams */}
        <Suspense fallback={null}>
          <PageProgress />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
