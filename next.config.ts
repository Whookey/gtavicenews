import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';
import { REMOTE_PATTERNS } from './src/config/images';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const config: NextConfig = {
  images: {
    formats: ['image/avif', 'image/webp'],
    // Sized to the layout's actual breakpoints rather than Next's defaults, so
    // a phone is never served a 1920px hero it will downscale.
    deviceSizes: [390, 640, 828, 1080, 1200, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    minimumCacheTTL: 604800,
    // Shared with the newsroom, which refuses to store a cover from a host
    // that is not here — see src/config/images.ts.
    remotePatterns: REMOTE_PATTERNS,
  },

  async headers() {
    return [
      {
        source: '/(.*\\.(?:js|css|woff2?|ttf|otf|eot|ico|svg|png|jpg|jpeg|gif|webp|avif))',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ];
  },

  compiler: {
    // Keep error and warn: they are what the admin dashboard's log panel reads
    // back from a production incident.
    removeConsole: process.env.NODE_ENV === 'production' ? { exclude: ['error', 'warn'] } : false,
  },

  experimental: {
    optimizePackageImports: ['lucide-react', '@supabase/supabase-js'],
  },

  compress: true,
  poweredByHeader: false,
  reactStrictMode: true,
};

export default withNextIntl(config);
