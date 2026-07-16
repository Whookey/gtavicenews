import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { routing } from '@/i18n/routing';
import { SITE_URL } from '@/lib/seo';
import type { Locale } from '@/types';

interface PageProps {
  params: Promise<{ locale: string }>;
}

export async function generateStaticParams() {
  return routing.locales.map(locale => ({ locale }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'pages.contact' });
  return {
    title: t('title'),
    alternates: {
      canonical: `${SITE_URL}/${locale}/contact`,
      languages: Object.fromEntries(routing.locales.map(l => [l, `${SITE_URL}/${l}/contact`])),
    },
  };
}

export default async function ContactPage({ params }: PageProps) {
  const { locale } = await params;
  if (!routing.locales.includes(locale as Locale)) notFound();

  const t = await getTranslations({ locale, namespace: 'pages.contact' });
  const tSite = await getTranslations({ locale, namespace: 'site' });

  const CONTACT_EMAIL = 'emirhantorlak811@gmail.com';

  const channels = [
    {
      title: t('generalTitle'),
      text: t('generalText'),
      email: CONTACT_EMAIL,
      color: 'cyan' as const,
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      ),
    },
    {
      title: t('pressTitle'),
      text: t('pressText'),
      email: CONTACT_EMAIL,
      color: 'yellow' as const,
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
          <polyline points="22,6 12,13 2,6" />
        </svg>
      ),
    },
    {
      title: t('dmcaTitle'),
      text: t('dmcaText'),
      email: CONTACT_EMAIL,
      color: 'pink' as const,
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        </svg>
      ),
    },
  ];

  const colorMap = {
    cyan: { border: 'border-neon-cyan/30', icon: 'text-neon-cyan', title: 'text-neon-cyan' },
    yellow: { border: 'border-neon-yellow/30', icon: 'text-neon-yellow', title: 'text-neon-yellow' },
    pink: { border: 'border-neon-pink/30', icon: 'text-neon-pink', title: 'text-neon-pink' },
  };

  return (
    <div className="pt-20 pb-20">
      {/* Header */}
      <div className="relative overflow-hidden mb-12">
        <div
          className="absolute inset-0 opacity-15"
          style={{ background: 'radial-gradient(ellipse at 50% 0%, rgba(93,242,255,0.25) 0%, rgba(255,211,122,0.2) 50%, transparent 70%)' }}
          aria-hidden
        />
        <div className="absolute inset-0 grid-bg opacity-10 pointer-events-none" aria-hidden />
        <div className="relative z-10 mx-auto max-w-4xl px-4 sm:px-6 py-16 text-center">
          <p className="font-mono text-xs tracking-[0.35em] uppercase text-neon-cyan mb-4">
            {tSite('name')}
          </p>
          <h1 className="font-display text-4xl sm:text-5xl md:text-6xl tracking-wide neon-text-yellow mb-4">
            {t('title')}
          </h1>
          <p className="text-ink-muted max-w-lg mx-auto leading-relaxed">{t('intro')}</p>
        </div>
      </div>

      {/* Contact channels */}
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <div className="space-y-6 mb-12">
          {channels.map(({ title, text, email, color, icon }) => {
            const c = colorMap[color];
            return (
              <div
                key={title}
                className={`glass rounded-2xl p-6 border ${c.border}`}
              >
                <div className={`mb-3 ${c.icon}`}>{icon}</div>
                <h2 className={`font-display text-xl tracking-wide mb-2 ${c.title}`}>{title}</h2>
                <p className="text-ink-muted text-sm leading-relaxed mb-3">{text}</p>
                <a href={`mailto:${email}`} className={`text-sm font-mono ${c.title} hover:underline`}>
                  {email}
                </a>
              </div>
            );
          })}
        </div>

        {/* Response time + disclaimer */}
        <div className="rounded-2xl border border-white/8 bg-bg-card p-6 space-y-3">
          <p className="text-ink-muted text-sm flex items-center gap-2">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="text-neon-cyan shrink-0" aria-hidden>
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
            {t('responseTime')}
          </p>
          <p className="text-ink-dim text-xs leading-relaxed">{t('disclaimer')}</p>
        </div>

        <div className="mt-12">
          <a
            href={`/${locale}`}
            className="inline-flex items-center gap-2 font-mono text-xs tracking-widest uppercase text-neon-cyan hover:text-neon-yellow transition-colors"
          >
            ← {locale === 'tr' ? 'Ana Sayfa' : locale === 'es' ? 'Inicio' : locale === 'de' ? 'Startseite' : 'Home'}
          </a>
        </div>
      </div>
    </div>
  );
}
