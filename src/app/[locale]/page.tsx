export const revalidate = 300; // 5-minute ISR cache — Hero renders instantly, content streams in

import { Suspense } from 'react';
import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { routing } from '@/i18n/routing';
import { buildWebsiteSchema, buildOrganizationSchema, SITE_URL } from '@/lib/seo';
import { forumPath, leaderboardPath, newsPath } from '@/lib/paths';
import Hero from '@/components/home/Hero';
import CommunityHub from '@/components/home/CommunityHub';
import HomepageContent from '@/components/home/HomepageContent';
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

  const t = await getTranslations({ locale: loc });
  const jsonLd = buildWebsiteSchema(loc);
  const orgSchema = buildOrganizationSchema();

  const fp = forumPath(loc);
  const lp = leaderboardPath(loc);
  const np = newsPath(loc);

  // All feature card strings from translation system
  const featureCards = [
    {
      href: `/${loc}/${fp}`,
      icon: '💬',
      color: '#5df2ff',
      title: t('nav.forum'),
      desc: t('forum.subtitle'),
    },
    {
      href: `/${loc}/${fp}/leaks`,
      icon: '📡',
      color: '#ff7d66',
      title: t('categories.leaks'),
      desc: loc === 'tr' ? 'Sızıntıları, dedikodları ve içeriden gelen bilgileri tartış.'
        : loc === 'es' ? 'Discute filtraciones, rumores e información privilegiada.'
        : loc === 'de' ? 'Diskutiere Leaks, Gerüchte und Insider-Informationen.'
        : 'Discuss leaks, rumors and insider information.',
    },
    {
      href: `/${loc}/${lp}`,
      icon: '🏆',
      color: '#ffd37a',
      title: t('nav.leaderboard'),
      desc: loc === 'tr' ? 'XP kazan, seviyeleri atla, Vice Legend ol.'
        : loc === 'es' ? 'Gana XP, sube de nivel, conviértete en Vice Legend.'
        : loc === 'de' ? 'XP verdienen, Level aufsteigen, Vice Legend werden.'
        : 'Earn XP, level up, become Vice Legend.',
    },
    {
      href: `/${loc}/trailer`,
      icon: '🎬',
      color: '#a78bfa',
      title: loc === 'tr' ? 'Fragman Analizörü' : loc === 'es' ? 'Analizador de Tráiler' : loc === 'de' ? 'Trailer-Analyzer' : 'Trailer Analyzer',
      desc: loc === 'tr' ? 'GTA VI fragmanlarını kare kare analiz et.'
        : loc === 'es' ? 'Analiza los tráilers de GTA VI fotograma a fotograma.'
        : loc === 'de' ? 'GTA VI Trailer Bild für Bild analysieren.'
        : 'Frame-by-frame GTA VI trailer analysis.',
    },
    {
      href: `/${loc}/auth/register`,
      icon: '⚡',
      color: '#22c55e',
      title: loc === 'tr' ? 'XP & Rozet Kazan' : loc === 'es' ? 'Gana XP y Medallas' : loc === 'de' ? 'XP & Badges verdienen' : 'Earn XP & Badges',
      desc: loc === 'tr' ? 'Gönderi paylaş, yorum yap, oy ver — her şey XP kazandırır.'
        : loc === 'es' ? 'Publica, comenta, vota — todo da XP.'
        : loc === 'de' ? 'Posten, kommentieren, abstimmen — alles gibt XP.'
        : 'Post, comment, vote — everything earns XP and badges.',
    },
    {
      href: `/${loc}/${np}`,
      icon: '🗞️',
      color: '#ff7d66',
      title: t('nav.news'),
      desc: loc === 'tr' ? 'Resmi Rockstar duyuruları, sızıntılar ve haberler.'
        : loc === 'es' ? 'Anuncios oficiales de Rockstar, filtraciones y noticias.'
        : loc === 'de' ? 'Offizielle Rockstar-Ankündigungen, Leaks und News.'
        : 'Official Rockstar announcements, leaks and GTA VI news.',
    },
  ];

  const rankLadder = [
    {
      name: loc === 'tr' ? 'Sokak Acemi' : loc === 'es' ? 'Principiante' : loc === 'de' ? 'Einsteiger' : 'Street Rookie',
      color: '#c5d0d7',
    },
    {
      name: loc === 'tr' ? 'Vice Gezgini' : loc === 'es' ? 'Explorador Vice' : loc === 'de' ? 'Vice Wanderer' : 'Vice Wanderer',
      color: '#a78bfa',
    },
    {
      name: loc === 'tr' ? 'Teori Şahini' : loc === 'es' ? 'Cazador Teorías' : loc === 'de' ? 'Theorie-Falke' : 'Theory Hawk',
      color: '#5df2ff',
    },
    {
      name: loc === 'tr' ? 'Rockstar Dedektif' : loc === 'es' ? 'Detective Rockstar' : loc === 'de' ? 'Rockstar-Detektiv' : 'Rockstar Detective',
      color: '#ffd37a',
    },
    {
      name: loc === 'tr' ? 'Vice Efsanesi' : loc === 'es' ? 'Leyenda Vice' : loc === 'de' ? 'Vice-Legende' : 'Vice Legend',
      color: '#ff7d66',
    },
  ];

  const sectionTitle   = loc === 'tr' ? 'Her Şey Tek Yerde' : loc === 'es' ? 'Todo en un Lugar' : loc === 'de' ? 'Alles an einem Ort' : 'Everything in One Place';
  const earnRankTitle  = loc === 'tr' ? 'RÜTBENI KAZAN' : loc === 'es' ? 'GANA TU RANGO' : loc === 'de' ? 'VERDIENE DEINEN RANG' : 'EARN YOUR RANK';
  const earnRankDesc   = loc === 'tr'
    ? 'Her gönderi, yorum ve oy XP kazandırır. 10 rütbeyi geç ve Vice Legend ol.'
    : loc === 'es'
    ? 'Cada publicación, comentario y voto da XP. Sube 10 rangos y conviértete en Vice Legend.'
    : loc === 'de'
    ? 'Jeder Post, Kommentar und jede Abstimmung gibt XP. Steige 10 Ränge auf und werde Vice Legend.'
    : 'Every post, comment, and vote earns XP. Climb 10 ranks on your path to Vice Legend.';
  const startEarningLabel = loc === 'tr' ? 'XP Kazanmaya Başla' : loc === 'es' ? 'Empezar a Ganar XP' : loc === 'de' ? 'XP verdienen starten' : 'Start Earning XP';
  const exploreLabel   = loc === 'tr' ? 'Keşfet →' : loc === 'es' ? 'Explorar →' : loc === 'de' ? 'Entdecken →' : 'Explore →';

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(orgSchema) }} />

      {/* Hero has no DB calls — renders instantly */}
      <Hero locale={loc} />

      {/* Content streams in behind the hero */}
      <Suspense fallback={<ContentSkeleton />}>
        <HomepageContent locale={loc} />
      </Suspense>

      <Suspense fallback={<CommunitySkeleton />}>
        <CommunityHub locale={loc} />
      </Suspense>

      {/* Platform features */}
      <section className="py-12 sm:py-16 border-t border-white/6">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 mb-8 justify-center">
            <span className="h-px w-12 bg-neon-gradient opacity-40" aria-hidden />
            <h2 className="font-display text-xl sm:text-2xl tracking-[0.28em] text-neon-cyan uppercase">
              {sectionTitle}
            </h2>
            <span className="h-px w-12 bg-neon-gradient opacity-40" aria-hidden />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {featureCards.map(card => (
              <a
                key={card.href}
                href={card.href}
                className="group relative overflow-hidden rounded-2xl border border-white/8 p-5 sm:p-6 transition-all duration-300 hover:-translate-y-1"
                style={{
                  background: 'linear-gradient(180deg, rgba(15,27,36,0.92) 0%, rgba(8,19,26,0.96) 100%)',
                  boxShadow: '0 8px 24px rgba(0,0,0,0.24), inset 0 1px 0 rgba(255,255,255,0.04)',
                }}
              >
                {/* top accent bar */}
                <div
                  className="absolute top-0 left-0 right-0 h-0.5 opacity-70 transition-opacity duration-300 group-hover:opacity-100"
                  style={{ background: `linear-gradient(90deg, transparent, ${card.color}, transparent)` }}
                  aria-hidden
                />
                {/* glow on hover */}
                <div
                  className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none rounded-2xl"
                  style={{ boxShadow: `inset 0 0 40px ${card.color}08, 0 0 0 1px ${card.color}18` }}
                  aria-hidden
                />
                <div className="relative z-10">
                  <div
                    className="text-2xl w-12 h-12 flex items-center justify-center rounded-xl mb-4 transition-transform duration-300 group-hover:scale-105"
                    style={{ background: `${card.color}12`, border: `1px solid ${card.color}22` }}
                  >
                    {card.icon}
                  </div>
                  <h3 className="font-display text-xl tracking-wide mb-2 leading-tight" style={{ color: card.color }}>
                    {card.title}
                  </h3>
                  <p className="text-sm text-ink-muted leading-relaxed mb-4">{card.desc}</p>
                  <span
                    className="inline-flex items-center gap-1.5 text-xs font-mono tracking-wider transition-colors duration-200"
                    style={{ color: `${card.color}88` }}
                  >
                    {exploreLabel}
                    <svg width="10" height="10" viewBox="0 0 10 10" fill="none" className="transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden>
                      <path d="M2 5h6M5 2l3 3-3 3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </span>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* Rank progression */}
      <section className="py-12 sm:py-16 border-t border-white/6">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div
            className="rounded-2xl border border-neon-yellow/14 overflow-hidden"
            style={{ background: 'linear-gradient(135deg, rgba(255,211,122,0.04) 0%, rgba(93,242,255,0.03) 60%, rgba(255,125,102,0.04) 100%)' }}
          >
            {/* Top section */}
            <div className="p-6 sm:p-8 lg:p-10 text-center border-b border-white/6">
              <p className="font-mono text-[0.62rem] tracking-[0.38em] uppercase text-neon-cyan mb-2">
                {loc === 'tr' ? 'Topluluk Sıralaması' : loc === 'es' ? 'Sistema de Rangos' : loc === 'de' ? 'Rang-System' : 'Rank System'}
              </p>
              <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl tracking-widest text-neon-yellow mb-3">
                {earnRankTitle}
              </h2>
              <p className="text-ink-muted max-w-lg mx-auto mb-0 text-sm leading-relaxed">
                {earnRankDesc}
              </p>
            </div>

            {/* Rank progression visual */}
            <div className="p-6 sm:p-8">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-0 mb-8">
                {rankLadder.map((rank, i) => (
                  <div key={rank.name} className="flex sm:flex-1 items-center sm:flex-col gap-3 sm:gap-1.5">
                    <div
                      className="flex-1 sm:w-full sm:flex-none text-center px-2 py-2 sm:py-3 rounded-xl sm:rounded-lg border text-xs font-mono tracking-wide transition-all duration-300"
                      style={{
                        color: rank.color,
                        borderColor: `${rank.color}28`,
                        background: `${rank.color}08`,
                      }}
                    >
                      <div className="font-bold mb-0.5">{rank.name}</div>
                      <div className="opacity-60 text-[0.55rem]">{i * 5} LV</div>
                    </div>
                    {i < rankLadder.length - 1 && (
                      <svg
                        className="shrink-0 sm:hidden"
                        width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden
                      >
                        <path d="M6 2v8M2 6l4 4 4-4" stroke="#73828d" strokeWidth="1.4" strokeLinecap="round"/>
                      </svg>
                    )}
                    {i < rankLadder.length - 1 && (
                      <div className="hidden sm:flex flex-col items-center justify-center px-1">
                        <svg width="16" height="8" viewBox="0 0 16 8" fill="none" aria-hidden>
                          <path d="M1 4h14M10 1l4 3-4 3" stroke="#73828d" strokeWidth="1.2" strokeLinecap="round"/>
                        </svg>
                      </div>
                    )}
                  </div>
                ))}
              </div>
              <div className="text-center">
                <a href={`/${loc}/auth/register`} className="btn-neon inline-block">
                  {startEarningLabel}
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

function ContentSkeleton() {
  return (
    <section className="py-12 sm:py-16 border-t border-white/6">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Featured skeleton */}
        <div className="skeleton rounded-2xl h-[340px] mb-8" />
        {/* Grid skeleton */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="skeleton rounded-2xl h-64" />
          <div className="skeleton rounded-2xl h-64" />
        </div>
      </div>
    </section>
  );
}

function CommunitySkeleton() {
  return (
    <section className="py-12 sm:py-16 border-t border-white/6">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="skeleton h-8 w-48 rounded-lg mb-8" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-3">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="skeleton h-16 rounded-xl" />
            ))}
          </div>
          <div className="space-y-4">
            <div className="skeleton h-48 rounded-xl" />
            <div className="skeleton h-32 rounded-xl" />
          </div>
        </div>
      </div>
    </section>
  );
}
