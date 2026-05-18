export const dynamic = 'force-dynamic';

import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { routing } from '@/i18n/routing';
import { buildWebsiteSchema, SITE_URL } from '@/lib/seo';
import { forumPath, theoriesPath, leaderboardPath, newsPath } from '@/lib/paths';
import Hero from '@/components/home/Hero';
import CommunityHub from '@/components/home/CommunityHub';
import type { Locale } from '@/types';

interface HomePageProps {
  params: Promise<{ locale: string }>;
}

export async function generateStaticParams() {
  return routing.locales.map(locale => ({ locale }));
}

export async function generateMetadata({ params }: HomePageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'site' });
  return {
    title: t('name'),
    description: t('description'),
    metadataBase: new URL(SITE_URL),
    alternates: {
      canonical: `${SITE_URL}/${locale}`,
      languages: Object.fromEntries(routing.locales.map(l => [l, `${SITE_URL}/${l}`])),
    },
    openGraph: {
      title: `${t('name')} — ${t('tagline')}`,
      description: t('description'),
      url: `${SITE_URL}/${locale}`,
      locale,
      type: 'website',
      images: [{ url: `${SITE_URL}/og-image.jpg`, width: 1200, height: 630 }],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${t('name')} — ${t('tagline')}`,
      description: t('description'),
    },
  };
}

export default async function HomePage({ params }: HomePageProps) {
  const { locale } = await params;
  if (!routing.locales.includes(locale as Locale)) notFound();
  const loc = locale as Locale;

  const jsonLd = buildWebsiteSchema(loc);

  const fp = forumPath(loc);
  const tp = theoriesPath(loc);
  const lp = leaderboardPath(loc);
  const np = newsPath(loc);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* Community-first hero */}
      <Hero locale={loc} />

      {/* Community Hub — the main content */}
      <CommunityHub locale={loc} />

      {/* Feature cards */}
      <section className="py-12 sm:py-16 border-t border-white/6">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-2xl sm:text-3xl tracking-widest text-neon-cyan uppercase mb-6 sm:mb-8 text-center">
            Everything in One Place
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              {
                href: `/${loc}/${fp}`,
                icon: '💬',
                title: 'Community Forum',
                desc: '8 categories covering every aspect of GTA VI — theories, leaks, characters, map, missions, and more.',
                color: '#5df2ff',
              },
              {
                href: `/${loc}/${tp}`,
                icon: '🔍',
                title: 'Theory Hub',
                desc: 'Post your GTA VI theories. Community votes on credibility. The best theories rise to the top.',
                color: '#ffd37a',
              },
              {
                href: `/${loc}/trailer`,
                icon: '🎬',
                title: 'Trailer Analyzer',
                desc: 'Frame-by-frame analysis of official GTA VI trailers. Annotate, zoom, and discover hidden details.',
                color: '#ff7d66',
              },
              {
                href: `/${loc}/${lp}`,
                icon: '🏆',
                title: 'Leaderboard',
                desc: 'Top community members ranked by XP, theories, and reputation. Climb to Vice Legend.',
                color: '#ffd37a',
              },
              {
                href: `/${loc}/auth/register`,
                icon: '⚡',
                title: 'Earn XP & Badges',
                desc: 'Post threads, submit theories, and vote to earn XP. Level up from Street Rookie to Vice Legend.',
                color: '#a78bfa',
              },
              {
                href: `/${loc}/${np}`,
                icon: '📡',
                title: 'Breaking News',
                desc: 'Official Rockstar announcements, leaks, and GTA VI coverage — always up to date.',
                color: '#22c55e',
              },
            ].map(card => (
              <a
                key={card.href}
                href={card.href}
                className="group glass rounded-xl border border-white/8 p-5 hover:border-opacity-40 transition-all duration-300 hover:shadow-[0_0_20px_rgba(0,0,0,0.2)] hover:-translate-y-1"
                style={{ '--hover-color': card.color } as React.CSSProperties}
              >
                <div
                  className="text-3xl w-12 h-12 flex items-center justify-center rounded-xl mb-4 transition-transform duration-300 group-hover:scale-110"
                  style={{ background: `${card.color}15`, border: `1px solid ${card.color}25` }}
                >
                  {card.icon}
                </div>
                <h3
                  className="font-display text-xl tracking-wide mb-2 transition-colors"
                  style={{ color: card.color }}
                >
                  {card.title}
                </h3>
                <p className="text-sm text-ink-muted leading-relaxed">
                  {card.desc}
                </p>
                <div className="mt-3 text-xs font-mono tracking-wider transition-colors text-ink-muted group-hover:text-neon-cyan">
                  Explore →
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* Gamification teaser */}
      <section className="py-12 sm:py-16 border-t border-white/6">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="glass rounded-2xl border border-neon-yellow/15 p-6 sm:p-10 text-center"
            style={{ background: 'linear-gradient(135deg, rgba(255,211,122,0.04) 0%, rgba(93,242,255,0.04) 100%)' }}>
            <h2 className="font-display text-3xl sm:text-4xl tracking-widest text-neon-yellow mb-3">
              EARN YOUR RANK
            </h2>
            <p className="text-ink-muted max-w-lg mx-auto mb-6 text-sm sm:text-base leading-relaxed">
              Every post, theory, and vote earns XP. Level up through 10 ranks and unlock exclusive badges on your path to Vice Legend.
            </p>

            {/* Rank ladder */}
            <div className="flex items-center justify-center gap-1 sm:gap-2 flex-wrap mb-6">
              {[
                { name: 'Street Rookie', color: '#c5d0d7' },
                { name: 'Vice Wanderer', color: '#a78bfa' },
                { name: 'Theory Hawk', color: '#5df2ff' },
                { name: 'Rockstar Detective', color: '#ffd37a' },
                { name: 'Vice Legend', color: '#ff7d66' },
              ].map((rank, i) => (
                <div key={rank.name} className="flex items-center gap-1">
                  <span
                    className="text-[0.65rem] sm:text-xs font-mono px-2 py-1 rounded-full border"
                    style={{ color: rank.color, borderColor: `${rank.color}35`, background: `${rank.color}10` }}
                  >
                    {rank.name}
                  </span>
                  {i < 4 && <span className="text-ink-muted text-xs">→</span>}
                </div>
              ))}
            </div>

            <a href={`/${loc}/auth/register`} className="btn-neon inline-block">
              Start Earning XP
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
