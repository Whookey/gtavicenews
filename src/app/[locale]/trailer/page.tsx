import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { routing } from '@/i18n/routing';
import { SITE_URL } from '@/lib/seo';
import TrailerAnalyzer from '@/components/trailer/TrailerAnalyzer';
import type { Locale } from '@/types';

interface Props {
  params: Promise<{ locale: string }>;
}

export async function generateStaticParams() {
  return routing.locales.map(locale => ({ locale }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return {
    title: 'Trailer Frame Analyzer — GTAViceNews',
    description: 'Analyze GTA VI trailers frame by frame. Spot easter eggs, annotate scenes, and discuss discoveries with the community.',
    alternates: { canonical: `${SITE_URL}/${locale}/trailer` },
  };
}

export default async function TrailerPage({ params }: Props) {
  const { locale } = await params;
  if (!routing.locales.includes(locale as Locale)) notFound();
  const loc = locale as Locale;

  return (
    <div className="min-h-screen pt-20 pb-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-2">
            <span className="live-dot" aria-hidden />
            <span className="font-mono text-[0.65rem] tracking-[0.35em] uppercase text-neon-cyan">GTA VI</span>
          </div>
          <h1 className="font-display text-5xl sm:text-6xl tracking-wider text-neon-yellow mb-2">
            TRAILER ANALYZER
          </h1>
          <p className="text-ink-muted max-w-2xl">
            Scrub through GTA VI trailers frame by frame. Zoom in on details, tag easter eggs, and collaborate with the community to uncover every hidden secret.
          </p>
        </div>

        <TrailerAnalyzer locale={loc} />
      </div>
    </div>
  );
}
