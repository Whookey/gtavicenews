export const dynamic = 'force-dynamic';

import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { routing } from '@/i18n/routing';
import { getArticlesByLocale } from '@/lib/content';
import { SITE_URL } from '@/lib/seo';
import { sectionRobots } from '@/lib/section-index';
import { guidesPath } from '@/lib/paths';
import GuidesLayout from '@/components/guides/GuidesLayout';
import type { Locale } from '@/types';

interface GuidesPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ game?: string }>;
}

export async function generateStaticParams() {
  return routing.locales.map(locale => ({ locale }));
}

export async function generateMetadata({ params }: GuidesPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale });
  const gp = guidesPath(locale as Locale);
  return {
    title: t('nav.guides'),
    description: t('site.description'),
    alternates: {
      canonical: `${SITE_URL}/${locale}/${gp}`,
      languages: Object.fromEntries(
        routing.locales.map(l => [l, `${SITE_URL}/${l}/${guidesPath(l as Locale)}`])
      ),
    },
    // Deindexed while this section is empty in this locale. An empty listing
    // page is thin content, and a nav leading to several of them is exactly
    // what an ad-network reviewer reads as a low-value site.
    robots: await sectionRobots('guides', locale as Locale),
  };
}

export default async function GuidesPage({ params, searchParams }: GuidesPageProps) {
  const { locale } = await params;
  const { game } = await searchParams;

  if (!routing.locales.includes(locale as Locale)) notFound();
  const loc = locale as Locale;

  const allGuides = await getArticlesByLocale('guides', loc);
  const filtered = game
    ? allGuides.filter(g => g.frontmatter.game_tag === game)
    : allGuides;

  return (
    <GuidesLayout
      locale={loc}
      guides={filtered}
      allGuides={allGuides}
      activeGame={game ?? null}
    />
  );
}
