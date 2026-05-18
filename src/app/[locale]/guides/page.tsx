export const dynamic = 'force-dynamic';

import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { routing } from '@/i18n/routing';
import { getArticlesByLocale } from '@/lib/content';
import { SITE_URL } from '@/lib/seo';
import GuidesLayout from '@/components/guides/GuidesLayout';
import type { Locale } from '@/types';

interface GuidesPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ game?: string }>;
}

const GUIDES_PATH: Record<string, string> = {
  tr: '/tr/rehber', es: '/es/guia', de: '/de/leitfaden',
};

export async function generateStaticParams() {
  return routing.locales.map(locale => ({ locale }));
}

export async function generateMetadata({ params }: GuidesPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale });
  return {
    title: t('nav.guides'),
    description: t('site.description'),
    alternates: {
      canonical: `${SITE_URL}${GUIDES_PATH[locale] ?? `/${locale}/guides`}`,
      languages: Object.fromEntries(
        routing.locales.map(l => [l, `${SITE_URL}${GUIDES_PATH[l] ?? `/${l}/guides`}`])
      ),
    },
  };
}

export default async function GuidesPage({ params, searchParams }: GuidesPageProps) {
  const { locale } = await params;
  const { game } = await searchParams;

  if (!routing.locales.includes(locale as Locale)) notFound();

  const loc = locale as Locale;
  const [t, allGuides] = await Promise.all([
    getTranslations({ locale: loc }),
    getArticlesByLocale('guides', loc),
  ]);

  // Filter by game tag if provided
  const filtered = game
    ? allGuides.filter(g => g.frontmatter.game_tag === game)
    : allGuides;

  return (
    <GuidesLayout
      locale={loc}
      guides={filtered}
      allGuides={allGuides}
      activeGame={game ?? null}
      guidesPath={GUIDES_PATH[loc]}
      t={t}
    />
  );
}
