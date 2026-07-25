import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { routing } from '@/i18n/routing';
import { SITE_URL } from '@/lib/seo';
import TrailerAnalyzer from '@/components/trailer/TrailerAnalyzer';
import MiamiPageBanner from '@/components/ui/MiamiPageBanner';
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
    alternates: {
      canonical: `${SITE_URL}/${locale}/trailer`,
      languages: Object.fromEntries(routing.locales.map(l => [l, `${SITE_URL}/${l}/trailer`])),
    },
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
      <MiamiPageBanner
        eyebrow="GTA VI"
        title={L('FRAGMAN ANALİZÖRÜ', 'ANALIZADOR DE TRÁILER', 'TRAILER-ANALYZER', 'TRAILER ANALYZER')}
        subtitle={L(
          'GTA VI fragmanlarını kare kare incele. Gizli sırları etiketle ve topluluğun keşiflerini tartış.',
          'Analiza los tráilers de GTA VI fotograma a fotograma. Etiqueta secretos ocultos y debate los descubrimientos.',
          'Analysiere GTA VI Trailer Bild für Bild. Versteckte Geheimnisse markieren und mit der Community diskutieren.',
          'Scrub through GTA VI trailers frame by frame. Tag easter eggs and discuss discoveries.'
        )}
        accent="#a78bfa"
        accent2="#5df2ff"
        size="sm"
      />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-10">
        <TrailerAnalyzer locale={loc} />
      </div>
    </div>
  );
}
