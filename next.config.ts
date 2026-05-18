import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const config: NextConfig = {
  // ── Images ──────────────────────────────────────────────────────────
  images: {
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [390, 640, 750, 828, 1080, 1200, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256],
    minimumCacheTTL: 86400,
    remotePatterns: [
      { protocol: 'https', hostname: '**.supabase.co' },
      { protocol: 'https', hostname: 'static0.srcdn.com' },
      { protocol: 'https', hostname: '**.srcdn.com' },
      { protocol: 'https', hostname: '**.nme.com' },
      { protocol: 'https', hostname: '**.pcgamesn.com' },
      { protocol: 'https', hostname: '**.rockstarintel.com' },
      { protocol: 'https', hostname: '**.rockstargames.com' },
      { protocol: 'https', hostname: '**.gamespot.com' },
      { protocol: 'https', hostname: '**.ign.com' },
      { protocol: 'https', hostname: '**.gamerant.com' },
      { protocol: 'https', hostname: '**.gamesradar.com' },
      { protocol: 'https', hostname: 'images.unsplash.com' },
      { protocol: 'https', hostname: '**.eurogamer.net' },
      { protocol: 'https', hostname: '**.kotaku.com' },
      { protocol: 'https', hostname: '**.gamestar.de' },
    ],
  },

  // ── HTTP Headers ─────────────────────────────────────────────────────
  async headers() {
    return [
      {
        // Static assets — long cache
        source: '/(.*\\.(?:js|css|woff2?|ttf|otf|eot|ico|svg|png|jpg|jpeg|gif|webp|avif))',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
        ],
      },
      {
        // HTML pages — revalidate every 60s
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ];
  },

  // ── Compiler / experimental ──────────────────────────────────────────
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production' ? { exclude: ['error', 'warn'] } : false,
  },

  experimental: {
    // Only import the parts of these packages that are actually used
    optimizePackageImports: [
      'lucide-react',
      'framer-motion',
      'date-fns',
      '@supabase/supabase-js',
    ],
    // Partial prerendering — incrementally static where possible
    ppr: false,
  },

  // ── Compression ──────────────────────────────────────────────────────
  compress: true,

  // ── Powered-by header removal ────────────────────────────────────────
  poweredByHeader: false,
};

export default withNextIntl(config);
