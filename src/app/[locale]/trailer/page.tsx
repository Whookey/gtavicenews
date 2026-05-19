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
  const titles: Record<string, string> = {
    tr: 'Fragman Analizörü — GTAViceNews',
    es: 'Analizador de Tráiler — GTAViceNews',
    de: 'Trailer-Analyzer — GTAViceNews',
    en: 'Trailer Frame Analyzer — GTAViceNews',
  };
  const descs: Record<string, string> = {
    tr: 'GTA VI fragmanlarını kare kare analiz et. Gizli detayları keşfet ve toplulukla paylaş.',
    es: 'Analiza los tráilers de GTA VI fotograma a fotograma. Descubre secretos y compártelos con la comunidad.',
    de: 'Analysiere GTA VI Trailer Bild für Bild. Entdecke versteckte Details und teile sie mit der Community.',
    en: 'Analyze GTA VI trailers frame by frame. Spot easter eggs, annotate scenes, and discuss discoveries with the community.',
  };
  return {
    title: titles[locale] ?? titles.en,
    description: descs[locale] ?? descs.en,
    alternates: { canonical: `${SITE_URL}/${locale}/trailer` },
  };
}

export default async function TrailerPage({ params }: Props) {
  const { locale } = await params;
  if (!routing.locales.includes(locale as Locale)) notFound();
  const loc = locale as Locale;

  function L(tr: string, es: string, de: string, en: string) {
    return loc === 'tr' ? tr : loc === 'es' ? es : loc === 'de' ? de : en;
  }

  return (
    <div className="min-h-screen pt-20 pb-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-2">
            <span className="live-dot" aria-hidden />
            <span className="font-mono text-[0.65rem] tracking-[0.35em] uppercase text-neon-cyan">GTA VI</span>
          </div>
          <h1 className="font-display text-5xl sm:text-6xl tracking-wider text-neon-yellow mb-2">
            {L('FRAGMAN ANALİZÖRÜ', 'ANALIZADOR DE TRÁILER', 'TRAILER-ANALYZER', 'TRAILER ANALYZER')}
          </h1>
          <p className="text-ink-muted max-w-2xl">
            {L(
              'GTA VI fragmanlarını kare kare incele. Detayları yakınlaştır, gizli sırları etiketle ve topluluğun keşiflerini tartış.',
              'Analiza los tráilers de GTA VI fotograma a fotograma. Acerca los detalles, etiqueta secretos ocultos y debate los descubrimientos de la comunidad.',
              'Analysiere GTA VI Trailer Bild für Bild. Zoome in Details, markiere versteckte Geheimnisse und diskutiere Entdeckungen mit der Community.',
              'Scrub through GTA VI trailers frame by frame. Zoom in on details, tag easter eggs, and collaborate with the community to uncover every hidden secret.'
            )}
          </p>
        </div>
        <TrailerAnalyzer locale={loc} />
      </div>
    </div>
  );
}
