export const dynamic = 'force-dynamic';

import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { routing } from '@/i18n/routing';
import { buildWebsiteSchema, SITE_URL } from '@/lib/seo';
import { forumPath, leaderboardPath, newsPath } from '@/lib/paths';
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

      <Hero locale={loc} />
      <CommunityHub locale={loc} />

      {/* Platform features — no theories section, only forum-focused */}
      <section className="py-12 sm:py-16 border-t border-white/6">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-2xl sm:text-3xl tracking-widest text-neon-cyan uppercase mb-6 sm:mb-8 text-center">
            {sectionTitle}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            {featureCards.map(card => (
              <a
                key={card.href}
                href={card.href}
                className="group glass rounded-xl border border-white/8 p-4 sm:p-5 hover:border-white/16 transition-all duration-300 hover:-translate-y-0.5"
              >
                <div
                  className="text-2xl w-11 h-11 flex items-center justify-center rounded-xl mb-3 transition-transform duration-300 group-hover:scale-110 shrink-0"
                  style={{ background: `${card.color}15`, border: `1px solid ${card.color}25` }}
                >
                  {card.icon}
                </div>
                <h3 className="font-display text-lg tracking-wide mb-1.5" style={{ color: card.color }}>
                  {card.title}
                </h3>
                <p className="text-sm text-ink-muted leading-relaxed mb-2">{card.desc}</p>
                <span className="text-xs font-mono tracking-wider text-ink-muted group-hover:text-neon-cyan transition-colors">
                  {exploreLabel}
                </span>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* Rank ladder */}
      <section className="py-12 sm:py-16 border-t border-white/6">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div
            className="glass rounded-2xl border border-neon-yellow/15 p-6 sm:p-8 lg:p-10 text-center"
            style={{ background: 'linear-gradient(135deg, rgba(255,211,122,0.04) 0%, rgba(93,242,255,0.04) 100%)' }}
          >
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl tracking-widest text-neon-yellow mb-2">
              {earnRankTitle}
            </h2>
            <p className="text-ink-muted max-w-md mx-auto mb-6 text-sm leading-relaxed">
              {earnRankDesc}
            </p>
            <div className="flex items-center justify-center gap-1.5 sm:gap-2 flex-wrap mb-6">
              {rankLadder.map((rank, i) => (
                <div key={rank.name} className="flex items-center gap-1 sm:gap-1.5">
                  <span
                    className="text-[0.62rem] sm:text-xs font-mono px-2 py-1 rounded-full border"
                    style={{ color: rank.color, borderColor: `${rank.color}35`, background: `${rank.color}10` }}
                  >
                    {rank.name}
                  </span>
                  {i < rankLadder.length - 1 && <span className="text-ink-muted text-xs">→</span>}
                </div>
              ))}
            </div>
            <a href={`/${loc}/auth/register`} className="btn-neon inline-block">
              {startEarningLabel}
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
