import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { routing } from '@/i18n/routing';
import { SITE_URL } from '@/lib/seo';
import type { Locale } from '@/types';

interface PageProps {
  params: Promise<{ locale: string }>;
}

const LAST_UPDATED = '2025-01-01';

export async function generateStaticParams() {
  return routing.locales.map(locale => ({ locale }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'pages.privacy' });
  return {
    title: t('title'),
    alternates: {
      canonical: `${SITE_URL}/${locale}/privacy`,
      languages: Object.fromEntries(routing.locales.map(l => [l, `${SITE_URL}/${l}/privacy`])),
    },
    // Indexable on purpose: AdSense and Google Search both need to reach
    // the policy pages. A noindexed privacy policy reads as 'no policy'
    // to the review crawler and is a standard cause of rejection.
    robots: { index: true, follow: true },
  };
}

export default async function PrivacyPage({ params }: PageProps) {
  const { locale } = await params;
  if (!routing.locales.includes(locale as Locale)) notFound();

  const t = await getTranslations({ locale, namespace: 'pages.privacy' });
  const tSite = await getTranslations({ locale, namespace: 'site' });

  const sections = [
    { title: t('dataTitle'), text: t('dataText') },
    { title: t('cookiesTitle'), text: t('cookiesText') },
    { title: t('thirdPartyTitle'), text: t('thirdPartyText') },
    { title: t('disclaimerTitle'), text: t('disclaimerText') },
    { title: t('contactTitle'), text: t('contactText') },
  ];

  const homeLabel = locale === 'tr' ? 'Ana Sayfa' : locale === 'es' ? 'Inicio' : locale === 'de' ? 'Startseite' : 'Home';

  return (
    <LegalPage
      title={t('title')}
      intro={t('intro')}
      sections={sections}
      lastUpdated={`${t('lastUpdated')}: ${LAST_UPDATED}`}
      siteName={tSite('name')}
      backHref={`/${locale}`}
      backLabel={homeLabel}
    />
  );
}

function LegalPage({
  title,
  intro,
  sections,
  lastUpdated,
  siteName,
  backHref,
  backLabel = 'Home',
}: {
  title: string;
  intro: string;
  sections: { title: string; text: string }[];
  lastUpdated: string;
  siteName: string;
  backHref: string;
  backLabel?: string;
}) {
  return (
    <div className="pt-20 pb-20">
      {/* Header */}
      <div className="relative overflow-hidden mb-12">
        <div
          className="absolute inset-0 opacity-15"
          style={{ background: 'radial-gradient(ellipse at 50% 0%, rgba(93,242,255,0.3) 0%, transparent 70%)' }}
          aria-hidden
        />
        <div className="absolute inset-0 grid-bg opacity-10 pointer-events-none" aria-hidden />
        <div className="relative z-10 mx-auto max-w-4xl px-4 sm:px-6 py-16 text-center">
          <p className="font-mono text-xs tracking-[0.35em] uppercase text-neon-cyan mb-4">
            {siteName}
          </p>
          <h1 className="font-display text-4xl sm:text-5xl md:text-6xl tracking-wide neon-text-yellow mb-4">
            {title}
          </h1>
          <p className="font-mono text-xs text-ink-dim tracking-widest">{lastUpdated}</p>
        </div>
      </div>

      {/* Content */}
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <p className="text-ink-muted text-base leading-relaxed mb-10 border-l-2 border-neon-cyan/40 pl-4">
          {intro}
        </p>

        <div className="space-y-10">
          {sections.map(({ title: sTitle, text }) => (
            <section key={sTitle}>
              <h2 className="font-display text-2xl sm:text-3xl tracking-wide text-neon-yellow mb-3">
                {sTitle}
              </h2>
              <p className="text-ink-muted leading-relaxed">{text}</p>
            </section>
          ))}
        </div>

        <div className="mt-16">
          <a
            href={backHref}
            className="inline-flex items-center gap-2 font-mono text-xs tracking-widest uppercase text-neon-cyan hover:text-neon-yellow transition-colors"
          >
            ← {backLabel}
          </a>
        </div>
      </div>
    </div>
  );
}
