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
  const t = await getTranslations({ locale, namespace: 'pages.terms' });
  return {
    title: t('title'),
    alternates: {
      canonical: `${SITE_URL}/${locale}/terms`,
      languages: Object.fromEntries(routing.locales.map(l => [l, `${SITE_URL}/${l}/terms`])),
    },
    // Indexable on purpose: AdSense and Google Search both need to reach
    // the policy pages. A noindexed privacy policy reads as 'no policy'
    // to the review crawler and is a standard cause of rejection.
    robots: { index: true, follow: true },
  };
}

export default async function TermsPage({ params }: PageProps) {
  const { locale } = await params;
  if (!routing.locales.includes(locale as Locale)) notFound();
  const homeLabel = locale === 'tr' ? 'Ana Sayfa' : locale === 'es' ? 'Inicio' : locale === 'de' ? 'Startseite' : 'Home';

  const t = await getTranslations({ locale, namespace: 'pages.terms' });
  const tSite = await getTranslations({ locale, namespace: 'site' });

  const sections = [
    { title: t('useTitle'), text: t('useText') },
    { title: t('contentTitle'), text: t('contentText') },
    { title: t('ipTitle'), text: t('ipText') },
    { title: t('liabilityTitle'), text: t('liabilityText') },
    { title: t('changesTitle'), text: t('changesText') },
  ];

  return (
    <div className="pt-20 pb-20">
      <div className="relative overflow-hidden mb-12">
        <div
          className="absolute inset-0 opacity-15"
          style={{ background: 'radial-gradient(ellipse at 50% 0%, rgba(255,125,102,0.3) 0%, transparent 70%)' }}
          aria-hidden
        />
        <div className="absolute inset-0 grid-bg opacity-10 pointer-events-none" aria-hidden />
        <div className="relative z-10 mx-auto max-w-4xl px-4 sm:px-6 py-16 text-center">
          <p className="font-mono text-xs tracking-[0.35em] uppercase text-neon-pink mb-4">
            {tSite('name')}
          </p>
          <h1 className="font-display text-4xl sm:text-5xl md:text-6xl tracking-wide neon-text-yellow mb-4">
            {t('title')}
          </h1>
          <p className="font-mono text-xs text-ink-dim tracking-widest">
            {t('lastUpdated')}: {LAST_UPDATED}
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <p className="text-ink-muted text-base leading-relaxed mb-10 border-l-2 border-neon-pink/40 pl-4">
          {t('intro')}
        </p>

        <div className="space-y-10">
          {sections.map(({ title, text }) => (
            <section key={title}>
              <h2 className="font-display text-2xl sm:text-3xl tracking-wide text-neon-yellow mb-3">
                {title}
              </h2>
              <p className="text-ink-muted leading-relaxed">{text}</p>
            </section>
          ))}
        </div>

        <div className="mt-16">
          <a
            href={`/${locale}`}
            className="inline-flex items-center gap-2 font-mono text-xs tracking-widest uppercase text-neon-cyan hover:text-neon-yellow transition-colors"
          >
            ← {homeLabel}
          </a>
        </div>
      </div>
    </div>
  );
}
