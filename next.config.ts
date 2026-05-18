import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const config: NextConfig = {
  outputFileTracingRoot: require('path').join(__dirname, '../'),
  images: {
    remotePatterns: [
      // Supabase storage
      { protocol: 'https', hostname: '**.supabase.co' },
      // External image sources used for articles
      { protocol: 'https', hostname: 'static0.srcdn.com' },         // ScreenRant CDN
      { protocol: 'https', hostname: '**.srcdn.com' },
      { protocol: 'https', hostname: '**.nme.com' },                 // NME
      { protocol: 'https', hostname: '**.pcgamesn.com' },            // PCGamesN
      { protocol: 'https', hostname: '**.rockstarintel.com' },       // RockstarINTEL
      { protocol: 'https', hostname: '**.rockstargames.com' },       // Official Rockstar
      { protocol: 'https', hostname: '**.gamespot.com' },            // GameSpot
      { protocol: 'https', hostname: '**.ign.com' },                 // IGN
      { protocol: 'https', hostname: '**.gamerant.com' },            // Game Rant
      { protocol: 'https', hostname: '**.gamesradar.com' },          // GamesRadar
      { protocol: 'https', hostname: 'images.unsplash.com' },        // Unsplash
      { protocol: 'https', hostname: '**.eurogamer.net' },           // Eurogamer
      { protocol: 'https', hostname: '**.kotaku.com' },              // Kotaku
      { protocol: 'https', hostname: '**.gamestar.de' },             // GameStar DE
    ],
  },
  experimental: {
    optimizePackageImports: ['lucide-react', 'framer-motion'],
  },
};

export default withNextIntl(config);
